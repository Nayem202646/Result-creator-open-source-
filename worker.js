const cors = origin => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Vary": "Origin"
});
const reply = (data, status, origin) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", ...cors(origin) }
});
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "https://csit-12a08.web.app";
    if (origin !== allowed) return new Response("Origin not allowed", {status:403});
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers:cors(origin)});
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET")
      return new Response("AI assistant backend is running.",{headers:cors(origin)});
    if (url.pathname !== "/chat" || request.method !== "POST") return reply({error:"Not found"},404,origin);
    if (!env.GEMINI_API_KEY) return reply({error:"Backend is missing GEMINI_API_KEY."},503,origin);
    if (Number(request.headers.get("Content-Length") || 0) > 24000) return reply({error:"Request too large."},413,origin);
    try {
      const body = await request.json();
      if (!Array.isArray(body.messages) || !body.messages.length) return reply({error:"Please send a message."},400,origin);
      const messages = body.messages.slice(-16).map(item => ({
        role:item.role === "model" ? "model" : "user",
        parts:[{text:String(item.text || "").slice(0,4000)}]
      })).filter(item => item.parts[0].text.trim());
      if (!messages.length || messages[messages.length-1].role !== "user")
        return reply({error:"The last message must be from the user."},400,origin);
      const model = env.GEMINI_MODEL;
      if (!model) return reply({error:"Backend is missing GEMINI_MODEL. Set a currently supported Gemini model in Worker variables."},503,origin);
      const endpoint = "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY);
      const upstream = await fetch(endpoint,{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          systemInstruction:{parts:[{text:"তুমি একটি সহায়ক বাংলা ও ইংরেজি AI assistant। ব্যবহারকারীর ভাষা অনুযায়ী সহজ, নির্ভুল ও ভদ্রভাবে উত্তর দাও। অজানা তথ্য বানিয়ে বলবে না।"}]},
          contents:messages,generationConfig:{temperature:0.7,maxOutputTokens:1200}
        })
      });
      const data = await upstream.json();
      if (!upstream.ok) return reply({error:data?.error?.message || "AI provider request failed."},upstream.status===429?429:502,origin);
      const text = (data?.candidates?.[0]?.content?.parts || []).map(p=>p.text || "").join("").trim();
      if (!text) return reply({error:"AI returned an empty response."},502,origin);
      return reply({reply:text},200,origin);
    } catch (_) {
      return reply({error:"Could not process the request. Please try again."},500,origin);
    }
  }
};