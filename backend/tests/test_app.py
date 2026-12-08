import os
import tempfile
import unittest
from pathlib import Path


ROOT_DIR = Path(__file__).resolve().parents[1]


class AppTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory(ignore_cleanup_errors=True)
        os.environ["SECRET_KEY"] = "test-secret-key-for-local-tests"
        os.environ["DATABASE_PATH"] = str(Path(cls.temp_dir.name) / "test.db")
        os.environ["UPLOADS_DIR"] = str(Path(cls.temp_dir.name) / "uploads")
        os.environ["COOKIE_SECURE"] = "false"

        import sys

        sys.path.insert(0, str(ROOT_DIR))
        import app as app_module

        cls.app_module = app_module
        cls.app_module.app.config.update(TESTING=True)

    @classmethod
    def tearDownClass(cls):
        cls.temp_dir.cleanup()

    def setUp(self):
        self.client = self.app_module.app.test_client()

    def test_health_endpoint(self):
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.get_json()["success"])

    def test_registration_requires_terms_acceptance(self):
        response = self.client.post(
            "/api/register",
            json={
                "username": "TestUser",
                "email": "test@example.com",
                "password": "a-secure-password",
            },
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("Terms", response.get_json()["message"])

    def test_registration_and_login(self):
        registration = self.client.post(
            "/api/register",
            json={
                "username": "TestUser",
                "email": "test@example.com",
                "password": "a-secure-password",
                "termsAccepted": True,
            },
        )
        self.assertEqual(registration.status_code, 201)

        logout = self.client.post("/api/logout")
        self.assertEqual(logout.status_code, 200)

        login = self.client.post(
            "/api/login",
            json={
                "identifier": "test@example.com",
                "password": "a-secure-password",
            },
        )
        self.assertEqual(login.status_code, 200)

        me = self.client.get("/api/me")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.get_json()["user"]["username"], "TestUser")

    def test_profile_requires_authentication(self):
        response = self.client.get("/api/profile/1")

        self.assertEqual(response.status_code, 401)


if __name__ == "__main__":
    unittest.main()
