import * as migration_20261224_112636_initial from './20261224_112636_initial';
import * as migration_20261224_115755_remove_admins from './20261224_115755_remove_admins';
import * as migration_20261224_115759_subscriptions from './20261224_115759_subscriptions';
import * as migration_20261224_121746_daily_plan from './20261224_121746_daily_plan';

export const migrations = [
  {
    up: migration_20261224_112636_initial.up,
    down: migration_20261224_112636_initial.down,
    name: '20261224_112636_initial',
  },
  {
    up: migration_20261224_115755_remove_admins.up,
    down: migration_20261224_115755_remove_admins.down,
    name: '20261224_115755_remove_admins',
  },
  {
    up: migration_20261224_115759_subscriptions.up,
    down: migration_20261224_115759_subscriptions.down,
    name: '20261224_115759_subscriptions',
  },
  {
    up: migration_20261224_121746_daily_plan.up,
    down: migration_20261224_121746_daily_plan.down,
    name: '20261224_121746_daily_plan'
  },
];
