let opening=false,epoch=0,relay,last=0,watchdog,ignoreId;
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
  epoch++;
  clearTimeout(watchdog);
  clearTimeout(reconnect);
  last=0;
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
  const generation=epoch;
  const capture=await navigator.mediaDevices.getUserMedia({ audio: {echoCancellation:true,noiseSuppression:true} });
  if(epoch!==generation){
    capture.getTracks().forEach(track=>track.stop());
    throw Error("Call cancelled");
  }
  stream=capture;
  capture.getAudioTracks()[0].onended=()=>{if(call&&capture===stream)control("end").catch(stop)};
  let peer = (pc = new RTCPeerConnection({
    iceServers:
      location.hostname === "127.0.0.1"
        ? []
        : [{ urls: ["stun:stun.l.google.com:19302","stun:stun1.l.google.com:19302"] },...(relay?[relay]:[])],
  }));
  stream.getTracks().forEach((t) => peer.addTrack(t, stream));
  peer.ontrack = (e) => {
    if(peer!==pc)return;
    audio.srcObject = e.streams[0] || new MediaStream([e.track]);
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
  if (pc || call || opening) throw Error("Busy");
  opening=true;
  try {
    let peer = await prepare();
    const sdp=await gather(peer);
    if(pc!==peer || call)throw Error("Line busy");
    await signal({op:"dial",to,sdp});
    if(!call)stop();
  } catch (e) {
    stop();
    throw e;
  } finally {opening=false}
}
export async function control(op) {
  if(!call)return;
  if (op === "mute" && stream) {
    muted = !muted;
    stream.getAudioTracks().forEach((t) => (t.enabled = !muted));
    const key=ring.querySelector('[data-act="voice:mute"]');
    if(key)key.textContent=muted?"Unmute":"Mute";
    return;
  }
  if (op === "audio") return audio.play();
  if (op === "speaker") {
    let a = await navigator.mediaDevices.selectAudioOutput();
    return audio.setSinkId(a.deviceId);
  }
  if (op === "end") {
    let ref = call.id;
    ignoreId=ref;
    stop();
    return send({ op: "end", ref });
  }
  if (op === "accept" && !pc && !opening && !call.answer) {
    opening=true;
    const ref=call.id;
    try {
      let peer = await prepare();
      await peer.setRemoteDescription({
        type: "offer",
        sdp: call.offer + "\r\n",
      });
      const sdp=await gather(peer);
      if(pc===peer&&call?.id===ref)await send({op:"answer",ref,sdp});
    } catch (e) {
      if (call?.id===ref)await control("end");
      throw e;
    }finally{opening=false}
  }
}
window.addEventListener("pagehide",stop);
export function observe(d, signal, n) {
  relay=d.relay;
  send = signal;
  notify = n;
  let c = d.calls.find((k) => !k.end);
  if (!c) {
    if (call) stop();
    return;
  }
  if(c.id===ignoreId)return;
  if(call&&call.id!==c.id)stop();
  if(d.me.security?.tabConflict){stop();return}
  if(pc){
    clearTimeout(watchdog);
    watchdog=setTimeout(()=>{if(call){notify("Connection lost. Call ended.");stop()}},20000);
  }
  let incoming = c.to === d.me.uid;
  if(!pc&&(c.answer||!incoming)&&!opening){
    // Reloaded pages cannot resume a previous peer connection.
    ignoreId=c.id;
    stop();
    signal({op:"end",ref:c.id}).catch(()=>{ignoreId=null});
    return;
  }
  if (incoming && !call) notify("Incoming call");
  call = c;
  if (!incoming && pc && c.answer && !answered) {
    answered = true;
    pc.setRemoteDescription({ type: "answer", sdp: c.answer + "\r\n" }).catch(
      () => control("end").catch(stop),
    );
  }
  if (c.start && pc?.connectionState === "connected" && d.t - last > 4000) {
    last = d.t;
    signal({ op: "ping", ref: c.id }).catch(()=>{if(call?.id===c.id)last=0});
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
    (incoming&&!c.answer?"Incoming call":c.state) +
    " · " +
    (label||"Player") +
    (c.start ? " " + Math.floor((d.t - c.start) / 1000) + "s" : "");
}
