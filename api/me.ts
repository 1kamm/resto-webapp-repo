import type { VercelRequest, VercelResponse } from "@vercel/node";
import { handleApi, requireMethod } from "../backend/api";
import { requireUser } from "../backend/auth";

export default async function me(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET"]);
    const user = await requireUser(request);
    response.status(200).json({ user });
  });
}
