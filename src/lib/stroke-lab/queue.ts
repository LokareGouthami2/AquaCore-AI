import { createQueue } from "@/lib/queue";
import { analyzeStrokeLabVideo } from "@/lib/stroke-lab/analyze";

export const strokeLabQueue = createQueue<{ videoId: string }>("stroke-lab-analysis", async ({ videoId }) => {
  await analyzeStrokeLabVideo(videoId);
});
