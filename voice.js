let pc,
  stream,
  call,
  send,
  notify,
  answered = false,
  reconnect,
  muted = false;
const ring = document.querySelector("#ring"),
  audio = document.querySelector("#audio");
const btn = (s, a) => '<button data-act="voice:' + a + '">' + s + "</button>";
export function stop() {
  clearTimeout(reconnect);
  pc?.close();
  stream?.getTracks().forEach((t) => t.stop());
  audio.srcObject = null;
  pc = stream = call = null;
  answered = muted = false;
  ring.innerHTML = "";
}
async function prepare() {
  if (!navigator.mediaDevices)
    throw Error("Microphone requires HTTPS or localhost");
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let peer = (pc = new RTCPeerConnection({
    iceServers:
      location.hostname === "127.0.0.1"
        ? []
        : [{ urls: "stun:stun.l.google.com:19302" }],
  }));
  stream.getTracks().forEach((t) => peer.addTrack(t, stream));
  peer.ontrack = (e) => {
    audio.srcObject = e.streams[0];
    audio.play().catch(() => notify("Tap Enable audio"));
  };
  peer.onconnectionstatechange = async () => {
    if (peer !== pc) return;
    if (peer.connectionState === "connected") {
      clearTimeout(reconnect);
      try {
        await send({ op: "connected", ref: call.id });
      } catch {
        stop();
      }
    }
    if (["failed", "disconnected"].includes(peer.connectionState)) {
      clearTimeout(reconnect);
      reconnect = setTimeout(() => {
        if (pc === peer) control("end").catch(stop);
      }, 9000);
    }
  };
  return peer;
}
async function gather(peer) {
  await peer.setLocalDescription();
  for (let i = 0; i < 40 && peer.iceGatheringState !== "complete"; i++)
    await new Promise((r) => setTimeout(r, 100));
  if (!peer.localDescription.sdp.includes("a=candidate:"))
    throw Error("No network route for audio. Try another network.");
  return peer.localDescription.sdp;
}
export async function dial(to, signal) {
  if (pc || call) throw Error("Busy");
  try {
    let peer = await prepare();
    await signal({ op: "dial", to, sdp: await gather(peer) });
  } catch (e) {
    stop();
    throw e;
  }
}
export async function control(op) {
  if (op === "mute") {
    muted = !muted;
    stream.getAudioTracks().forEach((t) => (t.enabled = !muted));
    return;
  }
  if (op === "audio") return audio.play();
  if (op === "speaker") {
    let a = await navigator.mediaDevices.selectAudioOutput();
    return audio.setSinkId(a.deviceId);
  }
  if (op === "end") {
    let ref = call.id;
    stop();
    return send({ op: "end", ref });
  }
  if (op === "accept" && !pc) {
    try {
      let peer = await prepare();
      await peer.setRemoteDescription({
        type: "offer",
        sdp: call.offer + "\r\n",
      });
      await send({ op: "answer", ref: call.id, sdp: await gather(peer) });
    } catch (e) {
      if (call) await control("end");
      else stop();
      throw e;
    }
  }
}
let last = 0;
export function observe(d, signal, n) {
  send = signal;
  notify = n;
  let c = d.calls.find((k) => !k.end);
  if (!c) {
    if (call) stop();
    return;
  }
  let incoming = c.to === d.me.uid;
  if (incoming && !call) notify("Incoming call");
  call = c;
  if (!incoming && pc && c.answer && !answered) {
    answered = true;
    pc.setRemoteDescription({ type: "answer", sdp: c.answer + "\r\n" }).catch(
      () => control("end").catch(stop),
    );
  }
  if (c.start && pc?.connectionState === "connected" && d.t - last > 4500) {
    last = d.t;
    signal({ op: "ping", ref: c.id }).catch(stop);
  }
  let label = d.directory.find(
    (u) => u.uid === (incoming ? c.from : c.to),
  )?.name;
  ring.innerHTML =
    "<b></b>" +
    (incoming && !c.answer ? btn("Accept", "accept") : "") +
    btn(incoming && !c.answer ? "Reject" : "End", "end") +
    (c.start && stream
      ? btn(muted ? "Unmute" : "Mute", "mute") +
        (audio.paused ? btn("Enable audio", "audio") : "") +
        (navigator.mediaDevices.selectAudioOutput && audio.setSinkId
          ? btn("Speaker", "speaker")
          : "")
      : "");
  ring.firstChild.textContent =
    c.state +
    " · " +
    label +
    (c.start ? " " + Math.floor((d.t - c.start) / 1000) + "s" : "");
}
