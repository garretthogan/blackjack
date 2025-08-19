export function tableView(game) {
    console.log('hands remaining: ', game.remainingHands);
    console.log('chips: ', game.chips);
    console.log('chip target: ', game.chipTarget);
    console.log('\n');
    console.log('your hand: ', game.playerHand.map(c => c.friendlyName));
    console.log('current hand value: ', game.playerHandValue());
    console.log('\n');
    console.log('dealer shows: ', game.dealerHand.slice(0, game.dealerHand.length - 1).map(card => card.friendlyName));
}

export function drawCardView(nextCard, game) {
    console.log('you drew: ', [nextCard.friendlyName]);
    console.log('\n');
    console.log('your hand: ', game.playerHand.map(c => c.friendlyName));
    console.log('current hand value: ', game.playerHandValue());
    console.log('\n');
    console.log('dealer shows: ', game.dealerHand.slice(0, game.dealerHand.length - 1).map(card => card.friendlyName));
}

export function playInstructionsView() {
    console.log('\n');
    console.log('press [s] to stand or [h] to hit');
    console.log('ctrl-c to exit');
}

export function postPlayInstructionsView() {
    console.log('\n');
    console.log('press [n] to start the next hand');
    console.log('ctrl-c to exit');
}

export function endHandView(game) {
    console.log('your hand: ', game.playerHand.map(c => c.friendlyName));
    console.log('current hand value: ', game.playerHandValue());
    console.log('\n');
    console.log('dealer had: ', game.dealerHand.map(c => c.friendlyName));
    console.log('dealer hand value: ', game.dealerHandValue());
}

export function compareScoreView() {

}