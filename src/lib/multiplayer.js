import { supabase } from "./supabase";

export function joinChessRoom(roomCode, callbacks) {
  const clientId = Math.random().toString(36).slice(2);

  const channel = supabase.channel(`chess-room-${roomCode}`, {
    config: {
      broadcast: {
        self: false
      },
      presence: {
        key: clientId
      }
    }
  });

  channel
    .on("broadcast", { event: "move" }, ({ payload }) => {
      callbacks.onMove(payload);
    })
    .on("presence", { event: "sync" }, () => {
      const players = Object.keys(channel.presenceState()).length;
      callbacks.onPlayers(players);
    })
    .subscribe((status) => {
      if (status === "SUBSCRIBED") {
        channel.track({
          online_at: new Date().toISOString()
        });
      }
    });

  return {
    sendMove(move) {
      channel.send({
        type: "broadcast",
        event: "move",
        payload: move
      });
    },
    leave() {
      supabase.removeChannel(channel);
    }
  };
}
