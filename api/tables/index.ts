import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError } from "../../backend/api.js";
import { requireUser } from "../../backend/auth.js";
import { getSupabase } from "../../backend/supabase.js";

const tableSchema = z.object({
  tableId: z.string().uuid(),
  number: z.number(),
  capacity: z.number(),
  status: z.enum(["AVAILABLE", "OCCUPIED", "INACTIVE"])
});

export default async function tables(request: VercelRequest, response: VercelResponse) {
  await handleApi(request, response, async () => {
    requireMethod(request, response, ["GET", "POST"]);
    const user = await requireUser(request, request.method === "POST" ? ["ADMIN"] : ["ADMIN", "WAITER"]);
    const supabase = getSupabase();

    if (request.method === "GET") {
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("id, table_number, capacity, status")
        .order("table_number");
      throwIfDatabaseError(error);
      response.status(200).json((data ?? []).map((table) => tableSchema.parse({
        tableId: table.id,
        number: table.table_number,
        capacity: table.capacity,
        status: table.status
      })));
      return;
    }

    const input = z.object({
      number: z.number().int().positive(),
      capacity: z.number().int().positive()
    }).safeParse(request.body);
    if (!input.success) throw new ApiError(400, "Invalid table data");
    const { data, error } = await supabase
      .from("restaurant_tables")
      .insert({ table_number: input.data.number, capacity: input.data.capacity })
      .select("id, table_number, capacity, status")
      .single();
    throwIfDatabaseError(error);
    if (!data) throw new Error("Created table was not returned by the database");
    response.status(201).json({
      tableId: data.id,
      number: data.table_number,
      capacity: data.capacity,
      status: data.status,
      createdBy: user.userId
    });
  });
}
