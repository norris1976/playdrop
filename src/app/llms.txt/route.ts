import { llmsTxt } from "@/lib/llms";

export const dynamic = "force-static";
export const revalidate = 3600;

export function GET() {
  return new Response(llmsTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
