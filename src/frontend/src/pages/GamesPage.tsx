import { useState } from 'react';
import AppShell from '../components/layout/AppShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { usePlayCoinFlip, usePlayDiceRoll, useGetMyBalance } from '../hooks/useGames';
import { Coins, Dices, Loader2, Trophy, TrendingUp } from 'lucide-react';
import { toast } from 'sonner';

export default function GamesPage() {
  const { data: balance } = useGetMyBalance();
  const playCoinFlip = usePlayCoinFlip();
  const playDiceRoll = usePlayDiceRoll();

  const [coinGuess, setCoinGuess] = useState<'heads' | 'tails'>('heads');
  const [diceGuess, setDiceGuess] = useState('1');

  const handleCoinFlip = async () => {
    try {
      const result = await playCoinFlip.mutateAsync(coinGuess === 'heads');
      if (result.outcome === 'Win') {
        toast.success(`🎉 You won ${result.winnings} coins!`, {
          description: 'Your balance has been updated',
        });
      } else {
        toast.info('Better luck next time!', {
          description: 'Try again to win coins',
        });
      }
    } catch (error: any) {
      toast.error('Failed to play', {
        description: error.message || 'Please try again',
      });
    }
  };

  const handleDiceRoll = async () => {
    const guess = parseInt(diceGuess);
    if (isNaN(guess) || guess < 1 || guess > 6) {
      toast.error('Invalid guess', {
        description: 'Please select a number between 1 and 6',
      });
      return;
    }

    try {
      const result = await playDiceRoll.mutateAsync(BigInt(guess));
      if (result.outcome.includes('Win')) {
        toast.success(`🎉 You won ${result.winnings} coins!`, {
          description: result.outcome,
        });
      } else {
        toast.info('Better luck next time!', {
          description: result.outcome,
        });
      }
    } catch (error: any) {
      toast.error('Failed to play', {
        description: error.message || 'Please try again',
      });
    }
  };

  return (
    <AppShell
      title="Play Games"
      description="Test your luck and win coins to withdraw later"
    >
      <div className="mb-6">
        <Card className="bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center">
                  <Coins className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Your Balance</p>
                  <p className="text-3xl font-bold">{balance?.toString() || '0'}</p>
                </div>
              </div>
              <TrendingUp className="h-8 w-8 text-primary/50" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="arcade-glow">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <img
                src="/assets/generated/game-icon-1.dim_256x256.png"
                alt="Coin Flip"
                className="h-12 w-12 rounded-lg"
              />
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Coins className="h-5 w-5 text-primary" />
                  Coin Flip
                </CardTitle>
                <CardDescription>Win 10 coins</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">
                <strong>How to play:</strong> Choose heads or tails. If you guess correctly, you win 10 coins!
              </p>
            </div>

            <RadioGroup value={coinGuess} onValueChange={(v) => setCoinGuess(v as 'heads' | 'tails')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="heads" id="heads" />
                <Label htmlFor="heads" className="cursor-pointer">
                  Heads
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="tails" id="tails" />
                <Label htmlFor="tails" className="cursor-pointer">
                  Tails
                </Label>
              </div>
            </RadioGroup>

            <Button
              onClick={handleCoinFlip}
              disabled={playCoinFlip.isPending}
              className="w-full"
              size="lg"
            >
              {playCoinFlip.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Flipping...
                </>
              ) : (
                <>
                  <Trophy className="mr-2 h-4 w-4" />
                  Play Coin Flip
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        <Card className="arcade-glow-secondary">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <img
                src="/assets/generated/game-icon-2.dim_256x256.png"
                alt="Dice Roll"
                className="h-12 w-12 rounded-lg"
              />
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Dices className="h-5 w-5 text-secondary" />
                  Dice Roll
                </CardTitle>
                <CardDescription>Win 50 coins</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">
                <strong>How to play:</strong> Guess a number from 1 to 6. If the dice matches your guess, you win 50 coins!
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dice-guess">Your Guess (1-6)</Label>
              <Input
                id="dice-guess"
                type="number"
                min="1"
                max="6"
                value={diceGuess}
                onChange={(e) => setDiceGuess(e.target.value)}
                placeholder="Enter 1-6"
              />
            </div>

            <Button
              onClick={handleDiceRoll}
              disabled={playDiceRoll.isPending}
              className="w-full"
              size="lg"
              variant="secondary"
            >
              {playDiceRoll.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Rolling...
                </>
              ) : (
                <>
                  <Trophy className="mr-2 h-4 w-4" />
                  Roll Dice
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
