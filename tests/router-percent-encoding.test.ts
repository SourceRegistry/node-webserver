import {describe, expect, it} from "vitest";

import {json, Router, WebServer} from "../src";
import {useServerLifecycle} from "./test-helpers";

const {startServer} = useServerLifecycle();

describe("router percent-encoding", () => {
    it("matches static route segments with characters that URL percent-encodes", async () => {
        const app = new WebServer();
        app.GET("/café", () => json({r: "cafe"}));
        app.GET("/a b", () => json({r: "space"}));
        app.GET("/caf%C3%A9", () => json({r: "encoded"}));

        const port = await startServer(app);

        const cafe = await fetch(`http://127.0.0.1:${port}/caf%C3%A9`);
        expect(cafe.status).toBe(200);
        expect(await cafe.json()).toEqual({r: "cafe"});

        const space = await fetch(`http://127.0.0.1:${port}/a%20b`);
        expect(space.status).toBe(200);
        expect(await space.json()).toEqual({r: "space"});
    });

    it("decodes valid params and rejects malformed escapes with 400", async () => {
        const app = new WebServer();
        app.GET("/user/[id]", (e) => json({id: e.params.id}));

        const port = await startServer(app);

        const ok = await fetch(`http://127.0.0.1:${port}/user/%E2%82%AC`);
        expect(ok.status).toBe(200);
        expect(await ok.json()).toEqual({id: "€"});

        const bad = await fetch(`http://127.0.0.1:${port}/user/%ZZ`);
        expect(bad.status).toBe(400);
    });

    it("applies the same rules to nested router prefixes", async () => {
        const nested = new Router();
        nested.GET("/user/[id]", (e) => json({id: e.params.id}));

        const app = new WebServer();
        app.use("/café", nested);

        const port = await startServer(app);

        const ok = await fetch(`http://127.0.0.1:${port}/caf%C3%A9/user/%E2%82%AC`);
        expect(ok.status).toBe(200);
        expect(await ok.json()).toEqual({id: "€"});

        const bad = await fetch(`http://127.0.0.1:${port}/caf%C3%A9/user/%ZZ`);
        expect(bad.status).toBe(400);
    });
});
