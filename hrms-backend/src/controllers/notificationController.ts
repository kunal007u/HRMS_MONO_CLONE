import type { Request, Response } from "express"

export const notificationStream = (req: Request, res: Response) => {
    res.setHeader("Content-Type", "text/event-stream"); // Set the content type to text/event-stream for SSE this is important for the browser to understand that this is a stream of events
    res.setHeader("Cache-Control", "no-cache"); // Why: To prevent the browser from caching the response, ensuring that the client always receives the latest data.
    res.setHeader("Connection", "keep-alive"); // Why: To keep the connection open for continuous data flow, allowing the server to send multiple events over time.


    res.flushHeaders(); // Why: To immediately send the headers to the client, ensuring that the client starts receiving data without waiting for the entire response to be ready. if we don't flush the headers, the client may not receive any data until the entire response is complete, which defeats the purpose of streaming. by response means the data that is being sent from the server to the client. in this case, the data is being sent in chunks as events, and flushing the headers ensures that the client can start processing those events as soon as they arrive.

    const timer = setInterval(() => {
        res.write(`data: Server time: ${new Date().toISOString()}\n\n`);
    }, 5000);

    res.on("close", () => {
        clearInterval(timer);
        console.log("Notification connection closed");
    });
}