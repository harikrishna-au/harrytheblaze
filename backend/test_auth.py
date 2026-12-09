"""Session validation regression checks without calling Clerk or Supabase."""

import json
import time
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa

try:
    from backend import auth
except ImportError:
    import auth


class SessionTokenTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        public = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(cls.key.public_key()))
        public["kid"] = "test-key"
        auth._jwks_cache.update(keys={"test-key": public}, fetched_at=time.time())

    def token(self, **changes):
        now = int(time.time())
        claims = {
            "sub": "user_test", "sid": "sess_test",
            "iss": "https://clerk.harrytheblaze.site",
            "azp": "https://www.youreselected.in",
            "iat": now, "exp": now + 60,
        }
        claims.update(changes)
        return jwt.encode(claims, self.key, algorithm="RS256", headers={"kid": "test-key"})

    def test_valid_session(self):
        self.assertEqual(auth.verify_clerk_token(self.token()), "user_test")

    def test_invalid_sessions(self):
        with patch.dict("os.environ", {"CLERK_AUTHORIZED_PARTIES": "https://www.youreselected.in"}):
            for changes in (
                {"exp": int(time.time()) - 60}, {"sid": None},
                {"azp": "https://evil.example"}, {"azp": None},
                {"iss": "https://other.clerk.accounts.dev"},
            ):
                with self.subTest(changes=changes):
                    self.assertIsNone(auth.verify_clerk_token(self.token(**changes)))


class PremiumExpiryTests(unittest.TestCase):
    def test_clerk_metadata_does_not_grant_expired_access(self):
        with patch.dict("os.environ", {"CLERK_SECRET_KEY": "test-secret"}):
            with patch.object(auth.requests, "get") as get:
                response = get.return_value
                response.json.return_value = {"public_metadata": {
                    "isPremium": True,
                    "premiumExpiry": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat(),
                }}
                self.assertFalse(auth._premium_from_clerk("user_test"))
                response.json.return_value["public_metadata"]["premiumExpiry"] = (
                    datetime.now(timezone.utc) + timedelta(days=1)
                ).isoformat()
                self.assertTrue(auth._premium_from_clerk("user_test"))

    def test_expired_database_entitlement_cannot_be_overridden_by_stale_clerk_metadata(self):
        auth._premium_cache.clear()
        with patch.object(auth, "_premium_from_supabase", return_value=False):
            with patch.object(auth, "_premium_from_clerk", return_value=True) as clerk:
                self.assertFalse(auth.is_premium("user_test"))
                clerk.assert_not_called()


if __name__ == "__main__":
    unittest.main()
