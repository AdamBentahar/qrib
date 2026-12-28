import { Question } from '../../core/api/models';
import { Bubble } from './map-stage';

export function toBubble({ id, title, author, location, answersCount }: Question): Bubble {
  return {
    id,
    name: author.name,
    text: title,
    kind: 'question',
    isWaiting: answersCount === 0,
    ...location,
  };
}
