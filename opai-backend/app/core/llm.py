"""Server-only LLM adapter. Fail over only before any visible text has been emitted."""
import httpx
import json
from .config import get_settings

class AIUnavailable(Exception):
    pass


def stream(messages, *, json_mode=False):
    s = get_settings()
    providers = [(s.groq_api_key, s.groq_model, 'https://api.groq.com/openai/v1'),
                 (s.gemini_api_key, s.gemini_model, 'https://generativelanguage.googleapis.com/v1beta/openai')]
    for key, model, base in providers:
        if not key:
            continue
        emitted = False
        try:
            payload = {'model': model, 'messages': messages, 'stream': True, 'temperature': 0.3, 'max_tokens': 4096}
            if json_mode:
                payload['response_format'] = {'type': 'json_object'}
            with httpx.Client(timeout=s.llm_timeout_s) as client:
                with client.stream('POST', base + '/chat/completions', json=payload, headers={'Authorization': f'Bearer {key}'}) as response:
                    response.raise_for_status()
                    finished = False
                    for line in response.iter_lines():
                        if not line.startswith('data:'):
                            continue
                        raw = line[5:].strip()
                        if raw == '[DONE]':
                            finished = True
                            break
                        obj = json.loads(raw)
                        if obj.get('error'):
                            raise AIUnavailable()
                        for choice in obj.get('choices', []):
                            delta = choice.get('delta', {}).get('content')
                            if isinstance(delta, str) and delta:
                                emitted = True
                                yield delta
                            if choice.get('finish_reason') == 'stop':
                                finished = True
                            elif choice.get('finish_reason') not in (None, 'stop'):
                                raise AIUnavailable()
                    if emitted and finished:
                        return
        except (httpx.HTTPError, ValueError, TypeError, AttributeError, AIUnavailable):
            if emitted:
                raise AIUnavailable('AI response interrupted. Please retry.') from None
        if emitted:
            raise AIUnavailable('AI response interrupted. Please retry.')
    raise AIUnavailable('AI is unavailable. Check provider configuration or try again later.')


def complete(messages, *, json_mode=False):
    return ''.join(stream(messages, json_mode=json_mode))
