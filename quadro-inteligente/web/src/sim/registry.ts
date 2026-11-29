import type { SimKind } from "@qi/shared";
import type { SimModule } from "./types";
import { blocks } from "./modules/blocks";
import { circular } from "./modules/circular";
import { collision } from "./modules/collision";
import { energyRamp } from "./modules/energy";
import { incline } from "./modules/incline";
import { kinematics } from "./modules/kinematics";
import { orbit } from "./modules/orbit";
import { pendulum } from "./modules/pendulum";
import { photosynthesis } from "./modules/photosynthesis";
import { projectile } from "./modules/projectile";
import { quadratic } from "./modules/quadratic";
import { speedScale } from "./modules/speedScale";
import { stoichiometry } from "./modules/stoichiometry";
import { work } from "./modules/work";

export const SIM_MODULES: Record<SimKind, SimModule> = {
  speed_scale: speedScale,
  kinematics,
  projectile,
  circular,
  blocks,
  incline,
  work,
  energy_ramp: energyRamp,
  pendulum,
  collision,
  orbit,
  quadratic,
  stoichiometry,
  photosynthesis,
};
