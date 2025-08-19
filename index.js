import readline from 'readline';
import Blackjack from './blackjack.js';
import { playInstructionsView, postPlayInstructionsView } from './screens.js';

readline.emitKeypressEvents(process.stdin);

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const targetValue = 21;
const blackjackGame = new Blackjack(150, targetValue);
if (blackjackGame.handOver) {
    postPlayInstructionsView();
}

let floor = 0;
process.stdin.on("keypress", (str, key) => {
    console.clear();
    if (blackjackGame.roundOver) {
        if (key.name === 'r') {
            console.clear();
            blackjackGame.restart();
            console.log('game over, press [r] to restart.')
        }
    }

    if (blackjackGame.handOver) {
        if (key.name === 'n') {
            if (!blackjackGame.roundOver) {
                console.clear();
                blackjackGame.nextHand();
            }
        }
    }

    switch (key.name) {
        case 'h':
            blackjackGame.hit();

            break;
        case 's':
            console.clear();

            if (blackjackGame.dealerHandValue() <= 17) {
                blackjackGame.dealerHit();
            }

            if (blackjackGame.dealerHandValue() > 17) {
                blackjackGame.endHand();
            }

            break;
    }

    if (blackjackGame.playerHandValue() > blackjackGame.valueTarget) {
        blackjackGame.endHand();
    } else if (blackjackGame.playerHandValue() === blackjackGame.valueTarget) {
        blackjackGame.endHand();
    } else if (blackjackGame.dealerHandValue() === blackjackGame.valueTarget) {
        blackjackGame.endHand();
    } else if (blackjackGame.dealerHandValue() > blackjackGame.valueTarget) {
        blackjackGame.endHand();
    }

    if (blackjackGame.handOver) {
        postPlayInstructionsView();
    }

    if (key.ctrl && key.name === 'c') {
        process.exit();
    }
});

/**
 * Core gameplay loop:
 * - draw hands against dealer to beat them and avoid busting
 * - score chips based on each hand value and combos like 5 card charlie
 * - manage your deck by acquiring new jokers, relics, and consumables
 * - advance to the next floor
 * - repeat those steps until you cant reach the required chips to go to the next floor
 * 
 * player has a certain number of hands to score a certain number of chips. losing hands loses chips.
 */