export async function generateAIResponse(messages) {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
        throw new Error('OpenAI API key is not configured');
    }

    const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: process.env.OPENAI_MODEL || 'gpt-6-luna',
                messages: messages,
                reasoning_effort: 'none',
                max_completion_tokens: 500,
                store: false
            }),
            signal: AbortSignal.timeout(30000)
        }
    );

    if (!response.ok) {
        throw new Error(`AI request failed: ${response.status}`);
    }

    const data = await response.json();

    const answer = data.choices?.[0]?.message?.content;

    if (!answer) {
        throw new Error('AI returned an empty response');
    }

    return answer;
}