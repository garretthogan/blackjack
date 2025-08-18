import Blackjack from './blackjack.js';

const bj = new Blackjack(300, 21, true);
bj.nextHand({ player: ['ace', 'king'], dealer: [9, 7] });
