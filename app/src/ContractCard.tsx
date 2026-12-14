import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';

export function ContractCard({ end, days }: { end?: string | null; days: number | null }) {
  if (!end) return null;
  const warn = days !== null && days <= 30, red = days !== null && days <= 7;
  const col = red ? C.red : warn ? '#B45309' : C.teal;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: col, backgroundColor: red ? '#FEF2F2' : warn ? '#FFFBEB' : C.tealBg, borderRadius: 12, padding: 12, marginBottom: 14 }}>
      <Ionicons name="document-text" size={20} color={col} />
      <View style={{ flex: 1 }}><Text style={{ fontWeight: '800', color: C.text }}>Contract ends {end}</Text>
        <Text style={{ fontSize: 12, color: col }}>{days === null ? '' : days === 0 ? 'Ends today' : `${days} day${days === 1 ? '' : 's'} left`}{warn ? ' · contact your IC to extend' : ''}</Text></View>
    </View>
  );
}
