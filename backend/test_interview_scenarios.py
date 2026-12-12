"""Checks the case and discussion prompts without calling the AI provider."""
import importlib.util
import json
import sys
import types
import unittest
from pathlib import Path

sys.modules.setdefault("openai", types.SimpleNamespace(OpenAI=lambda **_kwargs: None))
spec = importlib.util.spec_from_file_location(
    "scenario_ai_utils", Path(__file__).parent / "services" / "ai_utils.py"
)
ai_utils = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ai_utils)


class FakeCompletions:
    def __init__(self):
        self.prompt = ""

    def create(self, **kwargs):
        self.prompt = kwargs["messages"][0]["content"]
        message = types.SimpleNamespace(content=json.dumps({
            "questions": [f"Question {i}" for i in range(1, 9)]
        }))
        return types.SimpleNamespace(choices=[types.SimpleNamespace(message=message)])


class ScenarioTests(unittest.TestCase):
    def setUp(self):
        self.completions = FakeCompletions()
        ai_utils.openai_client = types.SimpleNamespace(
            chat=types.SimpleNamespace(completions=self.completions)
        )

    def test_case_study_is_one_connected_case(self):
        questions = ai_utils.generate_scenario_questions("Python student", "case_study")
        self.assertEqual(len(questions["questions"]), 8)
        self.assertIn("one realistic", self.completions.prompt)
        self.assertIn("calculations", self.completions.prompt)

    def test_group_discussion_names_fictional_participants(self):
        questions = ai_utils.generate_scenario_questions("", "group_discussion")
        self.assertEqual(len(questions["questions"]), 8)
        self.assertIn("fictional participant", self.completions.prompt)
        self.assertIn("solo simulation", self.completions.prompt)

    def test_invalid_round_is_rejected(self):
        with self.assertRaises(ValueError):
            ai_utils.generate_scenario_questions("", "unknown")


if __name__ == "__main__":
    unittest.main()
