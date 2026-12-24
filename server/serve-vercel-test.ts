import server from "../api/game.js";
server.listen(0, "127.0.0.1", () => {
  const address = server.address();
  if (address && typeof address !== "string")
    console.log("Local: http://localhost:" + address.port);
});
