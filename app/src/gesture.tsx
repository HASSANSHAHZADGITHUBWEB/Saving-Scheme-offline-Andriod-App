import React from 'react';
import { View } from 'react-native';
import { Directions, Gesture, GestureDetector } from 'react-native-gesture-handler';
import { getPref } from './settings';

// Swipe right = back, swipe left = forward (next step). Each can be switched off in Settings.
export function SwipeNav({ children, onBack, onForward }: any) {
  const back = Gesture.Fling().direction(Directions.RIGHT).runOnJS(true).onEnd((_e, ok) => { if (ok && onBack && getPref('back')) onBack(); });
  const fwd = Gesture.Fling().direction(Directions.LEFT).runOnJS(true).onEnd((_e, ok) => { if (ok && onForward && getPref('forward')) onForward(); });
  return <GestureDetector gesture={Gesture.Race(back, fwd)}><View style={{ flex: 1 }}>{children}</View></GestureDetector>;
}
