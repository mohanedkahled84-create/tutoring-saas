import type { SupabaseClient } from "@supabase/supabase-js";
import { homeworkObject, ownsHomeworkObject } from "./files.js";
export async function purgeApprovedHomework(client: SupabaseClient, row: any): Promise<boolean> {
  if (row.status !== "approved" || !row.file_url) return false;
  const object = homeworkObject(row.file_url);
  if (!object || !ownsHomeworkObject(object.path, row.tenant_id, row.material_id, row.student_id))
    return false;
  // Another reference must remain usable; never delete an object shared by a different record.
  const shared = await client
    .from("homework_submissions")
    .select("id")
    .eq("file_url", row.file_url)
    .neq("id", row.id)
    .limit(1);
  if (shared.error) throw shared.error;
  if (shared.data?.length) return false;
  const removed = await client.storage.from(object.bucket).remove([object.path]);
  if (removed.error) throw removed.error;
  const saved = await client
    .from("homework_submissions")
    .update({ file_url: null, file_purged: true, file_size: 0 })
    .eq("id", row.id)
    .eq("tenant_id", row.tenant_id)
    .eq("status", "approved")
    .eq("file_url", row.file_url)
    .select("id");
  if (saved.error) throw saved.error;
  return Boolean(saved.data?.length);
}
export function createHomeworkCleanupWorker(client: SupabaseClient, warn = () => {}) {
  let running = false,
    stopped = false,
    cursor = "";
  return {
    stop() {
      stopped = true;
    },
    async tick() {
      if (stopped || running) return;
      running = true;
      try {
        let query = client
          .from("homework_submissions")
          .select("id,tenant_id,material_id,student_id,status,file_url")
          .eq("status", "approved")
          .not("file_url", "is", null)
          .order("id")
          .limit(25);
        if (cursor) query = query.gt("id", cursor);
        const result = await query;
        if (result.error) throw result.error;
        for (const row of result.data || []) {
          if (stopped) break;
          try {
            await purgeApprovedHomework(client, row);
          } catch {
            warn();
          }
          cursor = row.id;
        }
        if ((result.data || []).length < 25) cursor = "";
      } catch {
        warn();
      } finally {
        running = false;
      }
    },
  };
}
