import Blackjack from './blackjack.js';
import { tableView, playInstructionsView } from './screens.js';

function findCardInDeck(bj, nameOrValue) {
    return bj.shuffledDeck.find(c => c.name === nameOrValue || c.value === nameOrValue);
}

function dealTestHand(playerValues, dealerValues) {
    const bj = new Blackjack(300, 21, false);

    bj.hand = playerValues.map(v => findCardInDeck(bj, v));
    bj.dealerHand = dealerValues.map(v => findCardInDeck(bj, v));

    const used = [...bj.hand, ...bj.dealerHand];
    bj.shuffledDeck = bj.shuffledDeck.filter(
        c => !used.some(u => u.name === c.name && u.suit === c.suit)
    );

    if (!bj.isNaturalBJ()) {
        tableView(bj);
        playInstructionsView();
    }

    return bj;
}

dealTestHand(['ace', 'king'], [9, 7]);
