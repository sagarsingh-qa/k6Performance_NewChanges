import { options as baseOptions } from './utils/runConfig.js';
import milanaDefault from './milana-dataexport.js';
import autodocketDefault from './autodocket.js';

// Export two named scenario functions that proxy to module defaults
export function milanaScenario() {
  milanaDefault();
}

export function autodocketScenario() {
  autodocketDefault();
}

// Use the same stages/thresholds, but define two scenarios so they can run in parallel.
// k6 does not allow using `stages` alongside `scenarios`. Reuse thresholds from baseOptions
// and define scenarios-only execution here.
export const options = {
  thresholds: baseOptions.thresholds,
  scenarios: {
    milana: {
      exec: 'milanaScenario',
      executor: 'constant-vus',
      vus: parseInt(__ENV.TARGET || '2', 10),
      duration: (__ENV.HOLD || '15s'),
      startTime: (__ENV.RAMP_UP || '10s'),
      gracefulStop: (__ENV.RAMP_DOWN || '5s'),
    },
    autodocket: {
      exec: 'autodocketScenario',
      executor: 'constant-vus',
      vus: parseInt(__ENV.TARGET || '2', 10),
      duration: (__ENV.HOLD || '15s'),
      startTime: (__ENV.RAMP_UP || '10s'),
      gracefulStop: (__ENV.RAMP_DOWN || '5s'),
    }
  }
};
