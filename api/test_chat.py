"""/api/chat contract tests, model and PRISM faked. Run: cd api && python -m unittest test_chat"""
import os
import unittest
from unittest import mock

import httpx
from fastapi.testclient import TestClient

os.environ.update(LLM_API_KEY="bc", OPENAI_API_KEY="oa", PRISM_API_KEY="pt", PRISM_PROJECT_ID="p")
import chat  # noqa: E402
from fastapi import FastAPI  # noqa: E402

app = FastAPI()
app.include_router(chat.router)
client = TestClient(app)


class Resp:
    def __init__(self, data, status=200):
        self.data, self.status = data, status

    def raise_for_status(self):
        if self.status >= 400:
            raise httpx.HTTPStatusError("err", request=None, response=None)

    def json(self):
        return self.data


def fake_post(fail_primary=False):
    calls = []

    def post(url, **kw):
        calls.append((url, kw.get("json")))
        if "chat/completions" in url:
            if fail_primary and "openai.com" not in url:
                return Resp({}, 429)
            return Resp({"choices": [{"message": {"content": "ok"}}], "usage": {}})
        return Resp({})
    return post, calls


class ChatTest(unittest.TestCase):
    def ask(self, body, **kw):
        post, calls = fake_post(**kw)
        with mock.patch.object(chat.httpx, "post", post):
            r = client.post("/api/chat", json=body)
        self.assertEqual(r.status_code, 200)
        return r.json(), calls

    def test_reads_question_from_any_field(self):
        for key in ("message", "question", "input", "query"):
            _, calls = self.ask({key: "What is my deductible?", "session_id": "s"})
            self.assertEqual(calls[0][1]["messages"][-1], {"role": "user", "content": "What is my deductible?"})

    def test_passes_conversation_history(self):
        history = [{"role": "user", "content": "hi"}, {"role": "assistant", "content": "hello"}, {"role": "user", "content": "deductible?"}]
        _, calls = self.ask({"messages": history})
        self.assertEqual(calls[0][1]["messages"][1:], history)

    def test_block_convey_first_then_openai_fallback(self):
        _, calls = self.ask({"message": "x"})
        self.assertNotIn("openai.com", calls[0][0])
        _, calls = self.ask({"message": "x"}, fail_primary=True)
        self.assertIn("openai.com", calls[1][0])
        self.assertNotIn("thinking", calls[1][1])

    def test_traces_to_prism_with_session_and_agent(self):
        body, calls = self.ask({"message": "x", "session_id": "conv-1"})
        trace = calls[-1][1]
        self.assertTrue(calls[-1][0].endswith("/api/traces"))
        self.assertEqual((trace["session_id"], trace["agent_id"]), ("conv-1", chat.AGENT_ID))
        self.assertEqual(body, {"reply": "ok", "session_id": "conv-1"})


if __name__ == "__main__":
    unittest.main()
