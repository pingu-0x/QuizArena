"""Integration tests against FastAPI endpoints with isolated SQLite in-memory DB."""

from datetime import UTC, datetime, timedelta

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.enums import TentativeStatus
from app.models.tentative import Tentative


def _register_and_get_headers(
    client: TestClient,
    *,
    email: str,
    full_name: str,
    password: str,
    role: str,
) -> tuple[dict[str, str], int]:
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "full_name": full_name,
            "password": password,
            "role": role,
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return {"Authorization": f"Bearer {data['access_token']}"}, data["user"]["id"]


def test_start_and_submit_flow_no_corrige_leak_and_chrono(
    client: TestClient,
    db_session: Session,
) -> None:
    """Verify end-to-end start/resume/submit flow: zero answer key leak, scoring, and chrono."""
    # Health endpoint sanity check
    assert client.get("/health").json() == {"status": "ok"}

    teacher_headers, _ = _register_and_get_headers(
        client,
        email="prof@quizarena.dz",
        full_name="Prof Test",
        password="Password123!",
        role="ENSEIGNANT",
    )
    student1_headers, _ = _register_and_get_headers(
        client,
        email="etud1@quizarena.dz",
        full_name="Etudiant Un",
        password="Password123!",
        role="ETUDIANT",
    )
    student2_headers, _ = _register_and_get_headers(
        client,
        email="etud2@quizarena.dz",
        full_name="Etudiant Deux",
        password="Password123!",
        role="ETUDIANT",
    )

    # Teacher creates published quiz (1 FACILE, 1 MOYEN, 1 DIFFICILE)
    quiz_resp = client.post(
        "/api/v1/quizzes",
        headers=teacher_headers,
        json={
            "title": "Integration Chrono Quiz",
            "description": "Test quiz",
            "duration_max_seconds": 60,
            "network_margin_seconds": 5,
            "correct_points": "2.00",
            "wrong_points": "-0.50",
            "facile_count": 1,
            "moyen_count": 1,
            "difficile_count": 1,
            "is_published": True,
        },
    )
    assert quiz_resp.status_code == 201, quiz_resp.text
    quiz_id = quiz_resp.json()["id"]

    # Add 1 question per difficulty
    correct_by_id: dict[int, int] = {}
    for diff, idx in [("FACILE", 0), ("MOYEN", 1), ("DIFFICILE", 2)]:
        q_resp = client.post(
            f"/api/v1/quizzes/{quiz_id}/questions",
            headers=teacher_headers,
            json={
                "text": f"Question {diff}",
                "choices": ["Choix 0", "Choix 1", "Choix 2", "Choix 3"],
                "correct_index": idx,
                "difficulty": diff,
                "points": "2.00",
            },
        )
        assert q_resp.status_code == 201, q_resp.text
        correct_by_id[q_resp.json()["id"]] = idx

    # Student 1 starts quiz -> verify NO correct_index / is_correct in response
    start_resp = client.post(f"/api/v1/quizzes/{quiz_id}/start", headers=student1_headers)
    assert start_resp.status_code == 201, start_resp.text
    start_data = start_resp.json()
    attempt_id = start_data["attempt_id"]
    assert len(start_data["questions"]) == 3
    for q in start_data["questions"]:
        assert "correct_index" not in q
        assert "is_correct" not in q

    # Resuming returns the exact same attempt & snapshotted question order
    resume_resp = client.post(f"/api/v1/quizzes/{quiz_id}/start", headers=student1_headers)
    assert resume_resp.status_code == 201
    assert resume_resp.json()["attempt_id"] == attempt_id
    assert [q["id"] for q in resume_resp.json()["questions"]] == [
        q["id"] for q in start_data["questions"]
    ]

    # Viewing own EN_COURS attempt must also NEVER leak answer key
    in_progress_view = client.get(f"/api/v1/attempts/{attempt_id}", headers=student1_headers)
    assert in_progress_view.status_code == 200
    for item in in_progress_view.json()["breakdown"]:
        assert item["correct_index"] is None
        assert item["is_correct"] is None

    # Student 1 submits on time: 1 correct (+2), 1 wrong (-0.5), 1 unanswered (0) => 1.50
    q_ids = [q["id"] for q in start_data["questions"]]
    submit_resp = client.post(
        f"/api/v1/attempts/{attempt_id}/submit",
        headers=student1_headers,
        json={
            "answers": [
                {"question_id": q_ids[0], "selected_index": correct_by_id[q_ids[0]]},
                {"question_id": q_ids[1], "selected_index": (correct_by_id[q_ids[1]] + 1) % 4},
                {"question_id": q_ids[2], "selected_index": None},
            ]
        },
    )
    assert submit_resp.status_code == 200, submit_resp.text
    result = submit_resp.json()
    assert result["status"] == "CORRIGEE"
    assert result["score"] == "1.50"
    assert result["correct_count"] == 1
    assert result["wrong_count"] == 1
    assert result["unanswered_count"] == 1
    assert result["rank"] == 1

    # Idempotency: submitting again must return 409 Conflict
    dup_resp = client.post(
        f"/api/v1/attempts/{attempt_id}/submit",
        headers=student1_headers,
        json={"answers": []},
    )
    assert dup_resp.status_code == 409

    # Student 2 starts attempt, then server clock exceeds deadline -> 409 TIME_EXCEEDED + REJETEE
    s2_start = client.post(f"/api/v1/quizzes/{quiz_id}/start", headers=student2_headers)
    assert s2_start.status_code == 201
    s2_attempt_id = s2_start.json()["attempt_id"]

    # Backdate started_at in DB by 120s (exceeds 60s + 5s margin)
    db_attempt = db_session.get(Tentative, s2_attempt_id)
    assert db_attempt is not None
    db_attempt.started_at = datetime.now(UTC) - timedelta(seconds=120)
    db_session.commit()

    late_resp = client.post(
        f"/api/v1/attempts/{s2_attempt_id}/submit",
        headers=student2_headers,
        json={"answers": []},
    )
    assert late_resp.status_code == 409
    assert late_resp.json()["code"] == "TIME_EXCEEDED"

    db_session.refresh(db_attempt)
    assert db_attempt.status == TentativeStatus.REJETEE
    assert db_attempt.rejection_reason == "TIME_EXCEEDED"

    # Leaderboard & Teacher Stats check
    lb_resp = client.get(f"/api/v1/quizzes/{quiz_id}/leaderboard", headers=student1_headers)
    assert lb_resp.status_code == 200
    assert len(lb_resp.json()) == 1
    assert lb_resp.json()[0]["score"] == "1.50"

    stats_resp = client.get(f"/api/v1/quizzes/{quiz_id}/stats", headers=teacher_headers)
    assert stats_resp.status_code == 200
    stats = stats_resp.json()
    assert stats["total_attempts"] == 2
    assert stats["graded_attempts"] == 1
    assert stats["rejected_attempts"] == 1
    assert stats["average_score"] == "1.50"


def test_rbac_and_import_endpoint(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    """Verify strict RBAC/ownership isolation, dirty CSV import endpoint, and OpenTDB fallback."""
    t1_headers, _ = _register_and_get_headers(
        client,
        email="t1@quizarena.dz",
        full_name="Teacher One",
        password="Password123!",
        role="ENSEIGNANT",
    )
    t2_headers, _ = _register_and_get_headers(
        client,
        email="t2@quizarena.dz",
        full_name="Teacher Two",
        password="Password123!",
        role="ENSEIGNANT",
    )
    s1_headers, _ = _register_and_get_headers(
        client,
        email="s1@quizarena.dz",
        full_name="Student One",
        password="Password123!",
        role="ETUDIANT",
    )
    s2_headers, _ = _register_and_get_headers(
        client,
        email="s2@quizarena.dz",
        full_name="Student Two",
        password="Password123!",
        role="ETUDIANT",
    )

    # Student cannot create a quiz
    assert (
        client.post(
            "/api/v1/quizzes",
            headers=s1_headers,
            json={"title": "Unauthorized Quiz", "facile_count": 1},
        ).status_code
        == 403
    )

    # Teacher 1 creates a published quiz
    quiz_id = client.post(
        "/api/v1/quizzes",
        headers=t1_headers,
        json={
            "title": "RBAC & Import Quiz",
            "facile_count": 1,
            "moyen_count": 0,
            "difficile_count": 0,
            "is_published": True,
        },
    ).json()["id"]

    # Teacher 2 cannot view questions, update, or delete Teacher 1's quiz
    assert client.get(f"/api/v1/quizzes/{quiz_id}/questions", headers=t2_headers).status_code == 403
    assert (
        client.put(
            f"/api/v1/quizzes/{quiz_id}",
            headers=t2_headers,
            json={"title": "Hijacked"},
        ).status_code
        == 403
    )
    assert client.delete(f"/api/v1/quizzes/{quiz_id}", headers=t2_headers).status_code == 403

    # Student cannot view teacher questions endpoint (answer keys) or stats
    assert client.get(f"/api/v1/quizzes/{quiz_id}/questions", headers=s1_headers).status_code == 403
    assert client.get(f"/api/v1/quizzes/{quiz_id}/stats", headers=s1_headers).status_code == 403

    # Teacher 1 uploads dirty CSV with 2 valid and 2 invalid rows
    csv_payload = (
        "text,choice_a,choice_b,choice_c,choice_d,correct_index,difficulty,points\n"
        "Capitale de l'Algerie?,Alger,Oran,Constantine,Bejaia,0,facile,2\n"
        "Ligne cassee,A,A,B,C,0,facile,2\n"
        "Mauvais index,A,B,C,D,9,moyen,2\n"
        "Langage de FastAPI?,Python,Ruby,Java,PHP,0,MOYEN,2.5\n"
    )
    import_resp = client.post(
        f"/api/v1/quizzes/{quiz_id}/questions/import",
        headers=t1_headers,
        files={"file": ("dirty_questions.csv", csv_payload.encode("utf-8"), "text/csv")},
    )
    assert import_resp.status_code == 200, import_resp.text
    report = import_resp.json()
    assert report["total_rows"] == 4
    assert report["accepted_count"] == 2
    assert report["rejected_count"] == 2
    assert len(report["accepted_ids"]) == 2
    assert len(report["rejected_rows"]) == 2

    # Student 1 starts attempt; Student 2 cannot read or submit Student 1's attempt
    s1_attempt_id = client.post(
        f"/api/v1/quizzes/{quiz_id}/start",
        headers=s1_headers,
    ).json()["attempt_id"]
    assert client.get(f"/api/v1/attempts/{s1_attempt_id}", headers=s2_headers).status_code == 403
    assert (
        client.post(
            f"/api/v1/attempts/{s1_attempt_id}/submit",
            headers=s2_headers,
            json={"answers": []},
        ).status_code
        == 403
    )

    # OpenTDB graceful timeout handling (patch import_service.httpx.Client only, not TestClient)
    class _TimeoutHttpClient:
        def __init__(self, **_kwargs) -> None:
            pass

        def __enter__(self) -> "_TimeoutHttpClient":
            return self

        def __exit__(self, *_args) -> None:
            return None

        def get(self, *_args, **_kwargs):
            raise httpx.TimeoutException("timed out")

    monkeypatch.setattr("app.services.import_service.httpx.Client", _TimeoutHttpClient)
    opentdb_err = client.post(
        f"/api/v1/quizzes/{quiz_id}/questions/import-opentdb?amount=2",
        headers=t1_headers,
    )
    assert opentdb_err.status_code == 503
    assert opentdb_err.json()["code"] == "OPENTDB_TIMEOUT"

    # OpenTDB success with HTML entity decoding & source=OPENTDB
    class _MockResponse:
        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return {
                "response_code": 0,
                "results": [
                    {
                        "difficulty": "hard",
                        "question": "What does &quot;HTTP&quot; stand for &amp; mean?",
                        "correct_answer": "HyperText Transfer Protocol",
                        "incorrect_answers": [
                            "High Transfer Text Process",
                            "Hyperlink Terminal Tool",
                            "Host Transport Text Path",
                        ],
                    }
                ],
            }

    class _SuccessHttpClient:
        def __init__(self, **_kwargs) -> None:
            pass

        def __enter__(self) -> "_SuccessHttpClient":
            return self

        def __exit__(self, *_args) -> None:
            return None

        def get(self, *_args, **_kwargs) -> _MockResponse:
            return _MockResponse()

    monkeypatch.setattr("app.services.import_service.httpx.Client", _SuccessHttpClient)
    opentdb_ok = client.post(
        f"/api/v1/quizzes/{quiz_id}/questions/import-opentdb?amount=1&difficulty=hard",
        headers=t1_headers,
    )
    assert opentdb_ok.status_code == 200, opentdb_ok.text
    assert opentdb_ok.json()["imported_count"] == 1
    assert opentdb_ok.json()["source"] == "OPENTDB"

    teacher_questions = client.get(
        f"/api/v1/quizzes/{quiz_id}/questions",
        headers=t1_headers,
    ).json()
    opentdb_q = [q for q in teacher_questions if q["source"] == "OPENTDB"][0]
    assert opentdb_q["text"] == 'What does "HTTP" stand for & mean?'
    assert opentdb_q["difficulty"] == "DIFFICILE"
    assert opentdb_q["choices"][opentdb_q["correct_index"]] == "HyperText Transfer Protocol"


def test_categories_question_bank_student_stats_and_global_leaderboard(
    client: TestClient,
) -> None:
    """Verify category catalog/filtering, teacher question bank, student stats & leaderboard."""
    # Public category catalog endpoint
    cat_resp = client.get("/api/v1/categories")
    assert cat_resp.status_code == 200
    cat_values = {c["value"] for c in cat_resp.json()}
    for required in {
        "MATHEMATIQUES",
        "PHYSIQUE",
        "CHIMIE",
        "INFORMATIQUE",
        "PROGRAMMATION",
        "IA",
        "CYBERSECURITE",
        "RESEAUX",
        "BASES_DE_DONNEES",
        "ANGLAIS",
        "CULTURE_GENERALE",
    }:
        assert required in cat_values

    t1_headers, _ = _register_and_get_headers(
        client,
        email="cat_teacher1@quizarena.dz",
        full_name="Cat Teacher 1",
        password="Password123!",
        role="ENSEIGNANT",
    )
    t2_headers, _ = _register_and_get_headers(
        client,
        email="cat_teacher2@quizarena.dz",
        full_name="Cat Teacher 2",
        password="Password123!",
        role="ENSEIGNANT",
    )
    s1_headers, _ = _register_and_get_headers(
        client,
        email="cat_student1@quizarena.dz",
        full_name="Cat Student 1",
        password="Password123!",
        role="ETUDIANT",
    )

    # Create two categorized quizzes (IA and MATHEMATIQUES)
    ia_quiz = client.post(
        "/api/v1/quizzes",
        headers=t1_headers,
        json={
            "title": "Deep Learning Intro",
            "category": "IA",
            "facile_count": 1,
            "moyen_count": 0,
            "difficile_count": 0,
            "is_published": True,
        },
    ).json()
    math_quiz = client.post(
        "/api/v1/quizzes",
        headers=t1_headers,
        json={
            "title": "Linear Algebra Quiz",
            "category": "MATHEMATIQUES",
            "facile_count": 1,
            "moyen_count": 0,
            "difficile_count": 0,
            "is_published": True,
        },
    ).json()

    q_ia = client.post(
        f"/api/v1/quizzes/{ia_quiz['id']}/questions",
        headers=t1_headers,
        json={
            "text": "What is ReLU?",
            "choices": ["Activation", "Database", "Protocol", "Compiler"],
            "correct_index": 0,
            "difficulty": "FACILE",
        },
    ).json()
    q_math = client.post(
        f"/api/v1/quizzes/{math_quiz['id']}/questions",
        headers=t1_headers,
        json={
            "text": "Det(I) = ?",
            "choices": ["0", "1", "2", "3"],
            "correct_index": 1,
            "difficulty": "FACILE",
        },
    ).json()
    assert q_ia["category"] == "IA"
    assert q_math["category"] == "MATHEMATIQUES"

    # Filter quizzes by category for student
    ia_only = client.get("/api/v1/quizzes?category=IA", headers=s1_headers).json()
    assert len(ia_only) == 1
    assert ia_only[0]["id"] == ia_quiz["id"]

    # Teacher Question Bank filtering + ownership isolation
    bank_ia = client.get("/api/v1/questions?category=IA", headers=t1_headers).json()
    assert len(bank_ia) == 1
    assert bank_ia[0]["quiz_title"] == "Deep Learning Intro"
    # Teacher 2 sees empty question bank (strict ownership)
    assert client.get("/api/v1/questions", headers=t2_headers).json() == []
    # Student cannot access teacher question bank
    assert client.get("/api/v1/questions", headers=s1_headers).status_code == 403

    # Student completes both quizzes (IA = +2.00, MATH = -0.50)
    ia_start = client.post(f"/api/v1/quizzes/{ia_quiz['id']}/start", headers=s1_headers).json()
    client.post(
        f"/api/v1/attempts/{ia_start['attempt_id']}/submit",
        headers=s1_headers,
        json={"answers": [{"question_id": q_ia["id"], "selected_index": 0}]},
    )

    math_start = client.post(f"/api/v1/quizzes/{math_quiz['id']}/start", headers=s1_headers).json()
    client.post(
        f"/api/v1/attempts/{math_start['attempt_id']}/submit",
        headers=s1_headers,
        json={"answers": [{"question_id": q_math["id"], "selected_index": 0}]},
    )

    # Student Profile Stats endpoint (strictly ETUDIANT only)
    assert client.get("/api/v1/students/me/stats", headers=t1_headers).status_code == 403
    stats_resp = client.get("/api/v1/students/me/stats", headers=s1_headers)
    assert stats_resp.status_code == 200, stats_resp.text
    stats = stats_resp.json()
    assert stats["total_quizzes_taken"] == 2
    assert stats["graded_attempts"] == 2
    assert stats["total_points"] == "1.50"
    assert stats["best_score"] == "2.00"
    assert stats["success_rate"] == 50.0
    assert len(stats["category_progress"]) == 2
    assert len(stats["score_trend"]) == 2

    # Global leaderboard filtered by category
    lb_ia = client.get("/api/v1/leaderboard?category=IA", headers=s1_headers).json()
    assert len(lb_ia) == 1
    assert lb_ia[0]["total_points"] == "2.00"

    # Bulk delete questions respects ownership (teacher 2 deletes 0, teacher 1 deletes 1)
    t2_del = client.post(
        "/api/v1/questions/bulk-delete",
        headers=t2_headers,
        json={"question_ids": [q_math["id"]]},
    ).json()
    assert t2_del["deleted_count"] == 0
    t1_del = client.post(
        "/api/v1/questions/bulk-delete",
        headers=t1_headers,
        json={"question_ids": [q_math["id"]]},
    ).json()
    assert t1_del["deleted_count"] == 1


def test_user_profile_management_both_roles_and_validation(client: TestClient) -> None:
    """Verify PATCH/GET /api/v1/auth/me works for both roles and rejects invalid/immutable input."""
    # Unauthenticated PATCH -> 401
    unauth = client.patch("/api/v1/auth/me", json={"full_name": "Hacker"})
    assert unauth.status_code == 401

    teacher_headers, _ = _register_and_get_headers(
        client,
        email="profile_prof@quizarena.dz",
        full_name="Prof Initial",
        password="Password123!",
        role="ENSEIGNANT",
    )
    student_headers, _ = _register_and_get_headers(
        client,
        email="profile_student@quizarena.dz",
        full_name="Etudiant Initial",
        password="Password123!",
        role="ETUDIANT",
    )

    # Student updates full_name with a stale DiceBear URL -> seed auto-regenerates to new name
    patch_s = client.patch(
        "/api/v1/auth/me",
        headers=student_headers,
        json={
            "full_name": "  Ghada Gherraz  ",
            "avatar_url": "https://api.dicebear.com/7.x/initials/svg?seed=Yasmine+Khelifi",
            "bio": "  Master CS student focused on AI.  ",
        },
    )
    assert patch_s.status_code == 200, patch_s.text
    updated_s = patch_s.json()
    assert updated_s["full_name"] == "Ghada Gherraz"
    assert updated_s["avatar_url"] == (
        "https://api.dicebear.com/7.x/initials/svg"
        "?seed=Ghada+Gherraz&backgroundType=gradientLinear"
    )
    assert updated_s["bio"] == "Master CS student focused on AI."
    assert updated_s["role"] == "ETUDIANT"

    # GET /me reflects persisted updates and includes total_points
    me_s = client.get("/api/v1/auth/me", headers=student_headers)
    assert me_s.status_code == 200
    assert me_s.json()["full_name"] == "Ghada Gherraz"
    assert me_s.json()["bio"] == "Master CS student focused on AI."
    assert me_s.json()["total_points"] == "0.00"

    # Teacher sets a custom non-DiceBear URL -> preserved untouched when renaming
    patch_t = client.patch(
        "/api/v1/auth/me",
        headers=teacher_headers,
        json={
            "full_name": "Prof. Amira Updated",
            "avatar_url": "https://i.pravatar.cc/150?img=5",
            "bio": "Software Engineering Professor",
        },
    )
    assert patch_t.status_code == 200
    assert patch_t.json()["full_name"] == "Prof. Amira Updated"
    assert patch_t.json()["avatar_url"] == "https://i.pravatar.cc/150?img=5"

    # Renaming teacher with existing custom avatar URL keeps custom URL intact
    rename_t = client.patch(
        "/api/v1/auth/me",
        headers=teacher_headers,
        json={"full_name": "Prof. Amira Benali"},
    )
    assert rename_t.status_code == 200
    assert rename_t.json()["avatar_url"] == "https://i.pravatar.cc/150?img=5"

    # Clearing avatar_url & bio without changing full_name sets them to None
    clear_t = client.patch(
        "/api/v1/auth/me",
        headers=teacher_headers,
        json={"avatar_url": "", "bio": "   "},
    )
    assert clear_t.status_code == 200
    assert clear_t.json()["avatar_url"] is None
    assert clear_t.json()["bio"] is None

    # Updating full_name when avatar_url is None auto-generates DiceBear URL from new name
    regen_t = client.patch(
        "/api/v1/auth/me",
        headers=teacher_headers,
        json={"full_name": "Amira Benali"},
    )
    assert regen_t.status_code == 200
    assert regen_t.json()["avatar_url"] == (
        "https://api.dicebear.com/7.x/initials/svg"
        "?seed=Amira+Benali&backgroundType=gradientLinear"
    )

    # Invalid avatar URL schemes or malformed URLs -> 422
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=student_headers,
            json={"avatar_url": "javascript:alert(1)"},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=student_headers,
            json={"avatar_url": "not-a-valid-url"},
        ).status_code
        == 422
    )

    # Empty / too short full_name or >500-char bio -> 422
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=student_headers,
            json={"full_name": " A "},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=student_headers,
            json={"bio": "x" * 501},
        ).status_code
        == 422
    )

    # Attempting to modify immutable fields (email, role, password) -> 422
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=student_headers,
            json={"role": "ENSEIGNANT"},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=student_headers,
            json={"email": "hacked@quizarena.dz"},
        ).status_code
        == 422
    )


def test_avatar_upload_endpoint_validation_and_cloudinary_mock(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Verify POST /api/v1/auth/me/avatar enforces auth, file validation, and saves secure_url."""
    unauth = client.post(
        "/api/v1/auth/me/avatar",
        files={"file": ("avatar.png", b"\x89PNG\r\n\x1a\n0000", "image/png")},
    )
    assert unauth.status_code == 401

    headers, user_id = _register_and_get_headers(
        client,
        email="avatar_tester@quizarena.dz",
        full_name="Avatar Tester",
        password="Password123!",
        role="ETUDIANT",
    )

    bad_type = client.post(
        "/api/v1/auth/me/avatar",
        headers=headers,
        files={"file": ("evil.txt", b"not an image at all", "text/plain")},
    )
    assert bad_type.status_code == 400
    assert bad_type.json()["code"] == "INVALID_IMAGE_TYPE"

    spoofed = client.post(
        "/api/v1/auth/me/avatar",
        headers=headers,
        files={"file": ("fake.png", b"hello world fake png bytes", "image/png")},
    )
    assert spoofed.status_code == 400
    assert spoofed.json()["code"] == "INVALID_IMAGE_TYPE"

    huge_png = b"\x89PNG\r\n\x1a\n" + (b"\x00" * (5 * 1024 * 1024 + 10))
    too_big = client.post(
        "/api/v1/auth/me/avatar",
        headers=headers,
        files={"file": ("big.png", huge_png, "image/png")},
    )
    assert too_big.status_code == 400
    assert too_big.json()["code"] == "AVATAR_TOO_LARGE"

    monkeypatch.setenv("CLOUDINARY_CLOUD_NAME", "demo-cloud")
    monkeypatch.setenv("CLOUDINARY_API_KEY", "demo-key")
    monkeypatch.setenv("CLOUDINARY_API_SECRET", "demo-secret")
    from app.core.config import get_settings

    get_settings.cache_clear()
    captured: dict[str, object] = {}

    def _mock_upload(file_obj, **kwargs):
        captured["kwargs"] = kwargs
        captured["size"] = len(file_obj.read())
        return {
            "secure_url": (
                "https://res.cloudinary.com/demo-cloud/image/upload/v1/"
                f"quizarena/avatars/user_{user_id}.png"
            )
        }

    monkeypatch.setattr("app.services.auth_service.cloudinary.uploader.upload", _mock_upload)
    valid_png = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
    ok_resp = client.post(
        "/api/v1/auth/me/avatar",
        headers=headers,
        files={"file": ("me.png", valid_png, "image/png")},
    )
    get_settings.cache_clear()

    assert ok_resp.status_code == 200, ok_resp.text
    expected_url = (
        "https://res.cloudinary.com/demo-cloud/image/upload/v1/"
        f"quizarena/avatars/user_{user_id}.png"
    )
    assert ok_resp.json()["avatar_url"] == expected_url
    assert captured["kwargs"]["folder"] == "quizarena/avatars"
    assert captured["kwargs"]["resource_type"] == "image"

    me = client.get("/api/v1/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["avatar_url"] == expected_url
