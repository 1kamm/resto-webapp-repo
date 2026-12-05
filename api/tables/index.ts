import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { ApiError, handleApi, requireMethod, throwIfDatabaseError, throwIfRpcError } from "../../backend/api.js";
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
    if (request.query.tableId !== undefined) {
      requireMethod(request, response, ["PATCH"]);
      await requireUser(request, ["ADMIN"]);
      const tableId = z.string().uuid().safeParse(request.query.tableId);
      const input = z.object({
        number: z.number().int().positive().optional(),
        capacity: z.number().int().positive().optional(),
        status: z.enum(["AVAILABLE", "INACTIVE"]).optional()
      }).refine((value) => Object.keys(value).length > 0).safeParse(request.body);
      if (!tableId.success || !input.success) throw new ApiError(400, "Invalid table update");

      const supabase = getSupabase();
      if (input.data.status !== undefined) {
        const { error } = await supabase.rpc("set_restaurant_table_status", {
          p_table_id: tableId.data,
          p_status: input.data.status
        });
        throwIfRpcError(error);
      }

      const update: Record<string, string | number> = {};
      if (input.data.number !== undefined) update.table_number = input.data.number;
      if (input.data.capacity !== undefined) update.capacity = input.data.capacity;
      const result = Object.keys(update).length > 0
        ? await supabase.from("restaurant_tables").update(update).eq("id", tableId.data)
            .select("id, table_number, capacity, status").maybeSingle()
        : await supabase.from("restaurant_tables").select("id, table_number, capacity, status")
            .eq("id", tableId.data).maybeSingle();
      const { data, error } = result;
      throwIfDatabaseError(error);
      if (!data) throw new ApiError(404, "Table not found");
      response.status(200).json({
        tableId: data.id,
        number: data.table_number,
        capacity: data.capacity,
        status: data.status
      });
      return;
    }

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
