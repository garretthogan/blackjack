import fs from 'fs';
import { drawCardView, endHandView, playInstructionsView, tableView } from './screens.js';

function saveGame(data) {
    const jsonData = JSON.stringify(data, null, 2);
    fs.writeFileSync('save.json', jsonData, "utf8");
}

function loadSave() {
    const jsonData = JSON.parse(fs.readFileSync('save.json', 'utf-8'));
    return jsonData;
}

class Card {
    constructor(suit, value, name, mult, bonus) {
        this.suit = suit;
        this.value = value;
        this.name = name;
        this.mult = mult;
        this.value = value;
        this.bonus = bonus;
        this.friendlyName = `${name} of ${suitMap[suit]}`;
    }
}

const cardGenerator = (suit, value, name) => new Card(suit, value, name, 1, 0);

const suitMap = {
    [-2]: '*',
    [-1]: '*',
    0: '\u{2665}',
    1: '\u{2663}',
    2: '\u{2660}',
    3: '\u{2666}'
}

const values = suit => [cardGenerator(suit, 2, '2'), cardGenerator(suit, 3, '3'), cardGenerator(suit, 4, '4'), cardGenerator(suit, 5, '5'), cardGenerator(suit, 6, '6'), cardGenerator(suit, 7, '7'), cardGenerator(suit, 8, '8'), cardGenerator(suit, 9, '9'), cardGenerator(suit, 10, '10')];
const suits = [0, 1, 2, 3];
const royals = suit => [cardGenerator(suit, 10, 'king'), cardGenerator(suit, 10, 'queen'), cardGenerator(suit, 10, 'jack')];
const jokers = [cardGenerator(-1, -1, 'joker A'), cardGenerator(-2, -1, 'joker B')];

function shuffle(deck) {
    for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

function makeNewDeck() {
    return suits
        .map(s => {
            return [...values(s), ...royals(s), cardGenerator(s, 11, 'ace')];
        })
        .flat();
    // .concat(jokers);
}

class Modifier {
    constructor(game) {
        this.game = game;
    }

    applyMod() { }
}

class FiveCardCharlie extends Modifier {
    constructor(game) {
        super(game);
        this.multiplier = 2;
    }

    applyMod() {
        return this.game.hand.length === 5 && this.game.handValue <= this.game.valueTarget;
    }
}

class Pushy extends Modifier {
    constructor(game) {
        super(game);
        this.chips = 100;
    }

    applyMod() {
        return this.game.handValue() <= this.game.valueTarget && this.game.handValue() === this.game.dealerHandValue();
    }
}

export default class Blackjack {
    constructor(chipTarget, valueTarget = 21) {
        this.didLoseRound = false;
        this.handOver = false;
        this.roundOver = false;
        this.remainingHands = 6;
        this.shouldLoad = true;
        this.chipTarget = chipTarget;
        this.valueTarget = valueTarget;
        this.chips = 100;
        this.floor = 1;

        this.fccMod = new FiveCardCharlie(this);
        this.pushyMod = new Pushy(this);

        console.clear();
        this.nextHand();
    }

    shuffleDeck() {
        this.shuffledDeck = shuffle(this.deck);
    }

    drawHand() {
        this.hand = this.shuffledDeck.splice(0, 2);
    }

    dealerDrawHand() {
        this.dealerHand = this.shuffledDeck.splice(0, 2);
    }

    hit() {
        const nextCard = this.shuffledDeck.pop();
        this.hand.push(nextCard);
        drawCardView(nextCard, this);
        playInstructionsView(this);
    }

    dealerHit() {
        this.dealerHand.push(this.shuffledDeck.pop());
        tableView(this);
        playInstructionsView(this);
    }

    handValue() {
        return this.hand.reduce((sum, card) => {
            if (card.name === 'ace' && sum > 10) return 1 + sum;
            return sum + card.value + card.bonus * card.mult;
        }, 0);
    }

    dealerHandValue() {
        return this.dealerHand.reduce((sum, card) => {
            if (card.name === 'ace' && sum > 10) return 1 + sum;
            return sum + card.value + card.bonus * card.mult;
        }, 0);

    }

    isBlackjack(cards) {
        return cards.length === 2 && this.handValue.call({ hand: cards }) === 21;
    }

    checkNaturalBJ() {
        const playerBJ = this.isBlackjack(this.hand);
        const dealerBJ = this.isBlackjack(this.dealerHand);

        if (playerBJ && dealerBJ) {
            this.naturalOutcome = 'push';
            console.warn('push (both blackjack)');
            this.endHand();
            return true;
        }

        if (playerBJ) {
            this.naturalOutcome = 'win';
            console.log('blackjack! pays 150%!');
            this.chips += 15;
            this.endHand();
            return true;
        }

        if (dealerBJ) {
            this.naturalOutcome = 'lose';
            console.error('dealer blackjack');
            this.chips -= 10;
            this.endHand();
            return true;
        }

        return false;
    }

    endHand() {
        this.handOver = true;

        let wins = 0, losses = 0, pushes = 0;
        if (this.shouldLoad) {
            const saveData = loadSave();
            wins = saveData.wins;
            losses = saveData.losses;
            pushes = saveData.pushes;
        }

        let resultMsg = '';

        if (this.naturalOutcome) {
            if (this.naturalOutcome === 'win') { wins++; }
            else if (this.naturalOutcome === 'push') { pushes++; }
            else if (this.naturalOutcome === 'lose') { losses++; }
        } else {
            if (this.handValue() > this.dealerHandValue() && this.handValue() <= this.valueTarget) {
                resultMsg = 'you win!';
                this.chips += 10;
                wins++;
            } else if (this.handValue() === this.valueTarget && this.handValue() !== this.dealerHandValue()) {
                resultMsg = 'you win!';
                this.chips += 10;
                wins++;
            } else if (this.handValue() === this.dealerHandValue()) {
                resultMsg = 'push!';
                pushes++;
            } else if (this.dealerHandValue() > this.valueTarget) {
                resultMsg = 'dealer busts!';
                this.chips += 5;
                wins++;
            } else if (this.handValue() > this.valueTarget) {
                resultMsg = 'you bust!';
                this.chips -= 10;
                losses++;
            } else if (this.dealerHandValue() === this.valueTarget) {
                resultMsg = 'you lose!';
                this.chips -= 10;
                losses++;
            } else if (this.dealerHandValue() < this.valueTarget && this.handValue() < this.valueTarget) {
                resultMsg = 'you lose!';
                this.chips -= 10;
                losses++;
            }
        }

        // Only print results if this wasn't already a natural outcome
        if (!this.naturalOutcome) {
            if (resultMsg) console.log(resultMsg, '\n');
            console.log("your hand: ", this.hand.map(c => c.friendlyName));
            console.log("current hand value: ", this.handValue(), '\n');
            console.log("dealer had: ", this.dealerHand.map(c => c.friendlyName));
            console.log("dealer hand value: ", this.dealerHandValue());
        }

        this.remainingHands -= 1;
        if (this.remainingHands === 0) {
            this.roundOver = true;
        }

        saveGame({ wins, losses, pushes });
        this.naturalOutcome = null;
    }

    nextHand() {
        this.roundOver = false;
        this.handOver = false;
        this.deck = makeNewDeck();
        this.shuffleDeck();
        this.drawHand();
        this.dealerDrawHand();

        // Toggle this line and drawHand/dealerDrawHand to force hands for debugging
        // this.dealTestHands(['ace', 'king'], [9, 7]);

        tableView(this);
        playInstructionsView(this);

        if (this.checkNaturalBJ()) return;
    }

    findCardInDeck(nameOrValue) {
        return this.shuffledDeck.find(
            c => c.name === nameOrValue || c.value === nameOrValue
        );
    }

    restart() {
        this.remainingHands = 6;
        this.handOver = false;
        this.roundOver = false;
        this.chips = 100;
        this.deck = makeNewDeck();
        this.shuffleDeck();
        this.drawHand();
        this.dealerDrawHand();
        tableView(this);
        playInstructionsView(this);
    }

    // Takes 2 card arrays just for clarity
    dealTestHands(playerValues, dealerValues) {
        this.hand = playerValues.map(value => this.findCardInDeck(value));
        this.dealerHand = dealerValues.map(value => this.findCardInDeck(value));

        const usedCards = [...this.hand, ...this.dealerHand];
        this.shuffledDeck = this.shuffledDeck.filter(card => {
            return !usedCards.some(used => used.name === card.name && used.suit === card.suit);
        });
    }
}

/**
 * special ideas:
 * 
 * a spceial enhancement whree push rewards you with 2x as many chips as 21
 */