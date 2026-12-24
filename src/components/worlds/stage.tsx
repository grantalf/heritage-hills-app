/** The picture of a level on phones. Browsers use stage.web.tsx. */
import type { ImageRef } from 'expo-image';

import { ViewsStage, type StageProps } from './views-stage';

export function Stage(props: StageProps<ImageRef>) {
  return <ViewsStage {...props} />;
}
