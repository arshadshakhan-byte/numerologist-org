const endpoint = '/ai-numerology-consultant/api/chat';

export const localToday = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

/**
 * Asks the consultant and reports the reply as it is written.
 * Resolves to null, or to a message for the visitor when the reply failed.
 */
export async function requestReply({ profile, messages, brief = false, signal, onText, onCard }) {
  let problem = null;
  let finished = false;
  let wrote = false;
  const receive = line => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type === 'text') {
      wrote ||= Boolean(event.text.trim());
      onText(event.text);
    } else if (event.type === 'card') onCard(event.card);
    else if (event.type === 'error') problem = event.error;
    else if (event.type === 'done') finished = true;
  };
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({ profile, brief, today: localToday(), messages: messages.slice(-15).map(({ role, content }) => ({ role, content })) }),
    });
    if (response.status === 429) return 'You’ve asked a lot in a short time. Wait a minute, then try again.';
    if (!response.ok) return (await response.json().catch(() => null))?.error ?? 'The consultant is unavailable right now.';
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let pending = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (pending + value).split('\n');
      pending = lines.pop();
      lines.forEach(receive);
    }
    receive(pending);
    return problem ?? (finished && wrote ? null : 'The reply was interrupted. Please try again.');
  } catch (error) {
    return error.name === 'AbortError' ? null : 'The connection was lost. Check your internet and try again.';
  }
}
