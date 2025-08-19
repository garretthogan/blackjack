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
        return this.game.playerHand.length === 5 && this.game.playerHandValue() <= this.game.valueTarget;
    }
}

class Pushy extends Modifier {
    constructor(game) {
        super(game);
        this.chips = 100;
    }

    applyMod() {
        return this.game.playerHandValue() <= this.game.valueTarget && this.game.playerHandValue() === this.game.dealerHandValue();
    }
}

export default class Blackjack {
    constructor(chipTarget = 300, valueTarget = 21) {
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
        this.playerHand = this.shuffledDeck.splice(0, 2);
    }

    dealerDrawHand() {
        this.dealerHand = this.shuffledDeck.splice(0, 2);
    }

    hit() {
        const nextCard = this.shuffledDeck.pop();
        this.playerHand.push(nextCard);
        drawCardView(nextCard, this);
        playInstructionsView(this);
    }

    dealerHit() {
        this.dealerHand.push(this.shuffledDeck.pop());
        tableView(this);
        playInstructionsView(this);
    }

    handTotal(hand) {
        return hand.reduce((sum, card) => {
            if (card.name === 'ace' && sum > 10) return 1 + sum;
            return sum + card.value + card.bonus * card.mult;
        }, 0);
    }

    playerHandValue() {
        return this.handTotal(this.playerHand);
    }

    dealerHandValue() {
        return this.handTotal(this.dealerHand);
    }

    isBlackjack(cards) {
        return cards.length === 2 && this.handTotal(cards) === 21;
    }

    isNaturalBJ() {
        const playerBJ = this.isBlackjack(this.playerHand);
        const dealerBJ = this.isBlackjack(this.dealerHand);

        if (playerBJ && dealerBJ) {
            this.naturalOutcome = 'push';
            console.warn('push (both blackjack)');
            this.endHand();
            return true;
        }

        if (playerBJ) {
            this.naturalOutcome = 'win';
            console.log('natural blackjack pays 150%!');
            this.chips += 15;
            this.endHand();
            return true;
        }

        if (dealerBJ) {
            this.naturalOutcome = 'lose';
            console.error('dealer natural blackjack');
            this.chips -= 10;
            this.endHand();
            return true;
        }

        return false;
    }

    endHand() {
        this.handOver = true;

        let wins = 0;
        let losses = 0;
        let pushes = 0;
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
            if (this.playerHandValue() > this.dealerHandValue() && this.playerHandValue() <= this.valueTarget) {
                resultMsg = 'you win!';
                this.chips += 10;
                wins++;
            } else if (this.playerHandValue() === this.valueTarget && this.playerHandValue() !== this.dealerHandValue()) {
                resultMsg = 'you win!';
                this.chips += 10;
                wins++;
            } else if (this.playerHandValue() === this.dealerHandValue()) {
                resultMsg = 'push!';
                pushes++;
            } else if (this.dealerHandValue() > this.valueTarget) {
                resultMsg = 'dealer busts!';
                this.chips += 5;
                wins++;
            } else if (this.playerHandValue() > this.valueTarget) {
                resultMsg = 'you bust!';
                this.chips -= 10;
                losses++;
            } else if (this.dealerHandValue() === this.valueTarget) {
                resultMsg = 'you lose!';
                this.chips -= 10;
                losses++;
            } else if (this.dealerHandValue() < this.valueTarget && this.playerHandValue() < this.valueTarget) {
                resultMsg = 'you lose!';
                this.chips -= 10;
                losses++;
            }

            console.log('\n');
            endHandView(this);

            if (this.fccMod.applyMod()) {
                this.chips *= this.mod.multiplier;
                console.log('bonus hit!! ', this.chips);
            }

            if (this.pushyMod.applyMod()) {
                this.chips += this.pushyMod.chips;
                console.log('bonus chips for pushing!');
            }
        }

        // Only print results if this wasn't already a natural outcome
        if (!this.naturalOutcome) {
            if (resultMsg) console.log(resultMsg, '\n');
            console.log("your hand: ", this.playerHand.map(c => c.friendlyName));
            console.log("current hand value: ", this.playerHandValue(), '\n');
            console.log("dealer had: ", this.dealerHand.map(c => c.friendlyName));
            console.log("dealer hand value: ", this.dealerHandValue());
        }

        this.remainingHands -= 1;
        if (this.remainingHands === 0) {
            this.roundOver = true;

            if (this.chips < this.chipTarget) {
                console.clear();
                console.log('you lose on this round.');
                return;
            } else if (this.chips >= this.chipTarget) {
                this.remainingHands = 6;
                console.clear();
                console.log('you win this round!!');
            }
        }

        saveGame({ wins, losses, pushes });
        this.naturalOutcome = null;
    }

    nextHand(forcedHands = null) {
        this.roundOver = false;
        this.handOver = false;
        this.deck = makeNewDeck();
        this.shuffleDeck();

        if (forcedHands) {
            this.playerHand = forcedHands.player.map(v => this.findCardInDeck(v));
            this.dealerHand = forcedHands.dealer.map(v => this.findCardInDeck(v));
        } else {
            this.drawHand();
            this.dealerDrawHand();
        }

        tableView(this);

        if (this.isNaturalBJ()) {
            return;
        }

        playInstructionsView(this);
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
}

/**
 * special ideas:
 * 
 * a spceial enhancement whree push rewards you with 2x as many chips as 21
 */