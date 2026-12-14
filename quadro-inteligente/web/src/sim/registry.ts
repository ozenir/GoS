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
import { circleSector } from "./modules/circleSector";
import { speedScale } from "./modules/speedScale";
import { stoichiometry } from "./modules/stoichiometry";
import { work } from "./modules/work";
import { vectors } from "./modules/vectors";
import { pulleys } from "./modules/pulleys";
import { curve } from "./modules/curve";
import { spring } from "./modules/spring";
import { knot } from "./modules/knot";
import { lever } from "./modules/lever";
import { pressure } from "./modules/pressure";
import { buoyancy } from "./modules/buoyancy";
import { flow } from "./modules/flow";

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
  vectors,
  pulleys,
  curve,
  spring,
  knot,
  lever,
  pressure,
  buoyancy,
  flow,
  quadratic,
  circle_sector: circleSector,
  stoichiometry,
  photosynthesis,
};
