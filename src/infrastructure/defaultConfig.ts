import { parseRawGameConfig, type GameConfig } from '../domain';
import rawGameConfig from './gameConfig.json';

export const defaultGameConfig: GameConfig = parseRawGameConfig(rawGameConfig);
