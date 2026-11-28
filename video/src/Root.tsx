import { Composition } from "remotion";
import { AnuncioCafe } from "./AnuncioCafe";
import { FPS, H, W } from "./theme";
import { Explainer, timeline, type VideoId } from "./videos";

const VIDEOS: VideoId[] = ["anunciante", "estacionamiento", "conductor"];

export function Root() {
  return (
    <>
      <Composition id="anuncio-cafe" component={AnuncioCafe} durationInFrames={30 * FPS} fps={FPS} width={W} height={H} />
      {VIDEOS.map((v) => (
        <Composition
          key={v}
          id={v}
          component={Explainer}
          defaultProps={{ video: v }}
          durationInFrames={timeline(v).total}
          fps={FPS}
          width={W}
          height={H}
        />
      ))}
    </>
  );
}
