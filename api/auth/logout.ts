import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleApi, requireMethod } from "../../backend/api";
import { revokeSession } from "../../backend/auth";

export default async function logout(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["POST"]);
    await revokeSession(request);
    response.status(200).json({ success: true });
  });
}
