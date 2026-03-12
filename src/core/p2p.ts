export interface WebRtcSignal {
  type: "offer" | "answer";
  sdp: string;
  ice: RTCIceCandidateInit[];
}

export function createPeerConnection(): RTCPeerConnection {
  return new RTCPeerConnection({
    iceServers: [],
    bundlePolicy: "max-bundle",
    iceCandidatePoolSize: 0
  });
}

export function createChatDataChannel(
  peer: RTCPeerConnection,
  label: string = "p2p-chat"
): RTCDataChannel {
  return peer.createDataChannel(label, {
    ordered: true
  });
}

function gatherCandidates(peer: RTCPeerConnection): Promise<RTCIceCandidateInit[]> {
  return new Promise((resolve) => {
    const candidates: RTCIceCandidateInit[] = [];

    const timeout = setTimeout(() => {
      resolve(candidates);
    }, 1500);

    peer.onicecandidate = (event: RTCPeerConnectionIceEvent) => {
      if (event.candidate) {
        candidates.push(event.candidate.toJSON());
        return;
      }

      clearTimeout(timeout);
      resolve(candidates);
    };
  });
}

export async function buildOfferSignal(peer: RTCPeerConnection): Promise<WebRtcSignal> {
  const candidatePromise = gatherCandidates(peer);
  const offer = await peer.createOffer();
  await peer.setLocalDescription(offer);
  const ice = await candidatePromise;

  if (!peer.localDescription?.sdp) {
    throw new Error("Failed to generate local offer SDP");
  }

  return {
    type: "offer",
    sdp: peer.localDescription.sdp,
    ice
  };
}

export async function buildAnswerSignal(
  peer: RTCPeerConnection,
  offer: WebRtcSignal
): Promise<WebRtcSignal> {
  await peer.setRemoteDescription({
    type: "offer",
    sdp: offer.sdp
  });

  for (const candidate of offer.ice) {
    await peer.addIceCandidate(candidate);
  }

  const candidatePromise = gatherCandidates(peer);
  const answer = await peer.createAnswer();
  await peer.setLocalDescription(answer);
  const ice = await candidatePromise;

  if (!peer.localDescription?.sdp) {
    throw new Error("Failed to generate local answer SDP");
  }

  return {
    type: "answer",
    sdp: peer.localDescription.sdp,
    ice
  };
}

export async function applyAnswerSignal(
  peer: RTCPeerConnection,
  answer: WebRtcSignal
): Promise<void> {
  await peer.setRemoteDescription({
    type: "answer",
    sdp: answer.sdp
  });

  for (const candidate of answer.ice) {
    await peer.addIceCandidate(candidate);
  }
}
