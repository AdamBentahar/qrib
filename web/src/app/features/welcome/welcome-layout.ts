import { Component } from '@angular/core';
import { Icon } from '../../shared/icon/icon';

interface Sign {
  question: string;
  distance: string;
  side: 'left' | 'right';
}

/** What a visitor sees first: a signpost of questions, and the form that is projected into it. */
@Component({
  selector: 'app-welcome-layout',
  imports: [Icon],
  templateUrl: './welcome-layout.html',
  styleUrl: './welcome-layout.scss',
})
export class WelcomeLayout {
  protected readonly signs: readonly Sign[] = [
    { question: 'Where can I print two pages?', distance: '350 m', side: 'right' },
    { question: 'A quiet café with wifi?', distance: '600 m', side: 'left' },
    { question: 'شي خياط قريب من هنا؟', distance: '1.2 km', side: 'right' },
    { question: 'Who runs in the park at 6:30?', distance: '2 km', side: 'left' },
  ];
}
