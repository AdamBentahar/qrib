import { Question } from '../../core/api/models';
import { Bubble } from './map-stage';

export function toBubble({ id, title, author, location, answersCount }: Question): Bubble {
  return {
    id,
    portrait: author.portrait,
    text: title,
    kind: 'question',
    isWaiting: answersCount === 0,
    ...location,
  };
}
