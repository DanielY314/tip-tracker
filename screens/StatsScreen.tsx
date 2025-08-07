import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Button } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Calendar } from 'react-native-calendars';

type TipEntry = {
  date: string;
  restaurant: 'A' | 'B';
  tip: number;
};

export default function StatsScreen() {
  const [tipData, setTipData] = useState<Record<string, TipEntry[]>>({});
  const [viewMode, setViewMode] = useState<'week' | 'month' | 'custom'>('week');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    const loadData = async () => {
      const json = await AsyncStorage.getItem('@tips');
      if (json) {
        setTipData(JSON.parse(json));
      }
    };
    loadData();
  }, []);

  const toDate = (dateStr: string) => new Date(dateStr + 'T00:00:00');
  const getWeekStart = (date: Date) => {
    const copy = new Date(date);
    copy.setDate(copy.getDate() - copy.getDay());
    return copy;
  };

  const calculateTotal = (range: 'week' | 'month') => {
    const today = new Date();
    let totalA = 0;
    let totalB = 0;

    for (const date in tipData) {
      const d = toDate(date);
      const entries = tipData[date];

      if (range === 'week') {
        const startOfWeek = getWeekStart(today);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        if (d >= startOfWeek && d <= endOfWeek) {
          totalA += entries
            .filter((e) => e.restaurant === 'A')
            .reduce((sum, e) => sum + e.tip, 0);
          totalB += entries
            .filter((e) => e.restaurant === 'B')
            .reduce((sum, e) => sum + e.tip, 0);
        }
      }

      if (range === 'month') {
        if (
          d.getFullYear() === today.getFullYear() &&
          d.getMonth() === today.getMonth()
        ) {
          totalA += entries
            .filter((e) => e.restaurant === 'A')
            .reduce((sum, e) => sum + e.tip, 0);
          totalB += entries
            .filter((e) => e.restaurant === 'B')
            .reduce((sum, e) => sum + e.tip, 0);
        }
      }
    }

    return {
      A: totalA.toFixed(2),
      B: totalB.toFixed(2),
      total: (totalA + totalB).toFixed(2),
    };
  };

  const calculateCustomTotal = () => {
    if (!startDate || !endDate) return { A: '0.00', B: '0.00', total: '0.00' };

    let totalA = 0;
    let totalB = 0;
    const start = toDate(startDate);
    const end = toDate(endDate);

    for (const date in tipData) {
      const d = toDate(date);
      const entries = tipData[date];
      if (d >= start && d <= end) {
        totalA += entries
          .filter((e) => e.restaurant === 'A')
          .reduce((sum, e) => sum + e.tip, 0);
        totalB += entries
          .filter((e) => e.restaurant === 'B')
          .reduce((sum, e) => sum + e.tip, 0);
      }
    }

    return {
      A: totalA.toFixed(2),
      B: totalB.toFixed(2),
      total: (totalA + totalB).toFixed(2),
    };
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>📊 팁 통계</Text>

      {/* 모드 변경 버튼 */}
      <View style={styles.buttonRow}>
        <Button title="주간" onPress={() => setViewMode('week')} />
        <Button title="월간" onPress={() => setViewMode('month')} />
        <Button title="사용자 지정" onPress={() => setViewMode('custom')} />
      </View>

      {/* 주간/월간 결과 표시 */}
      {viewMode !== 'custom' && (
        (() => {
          const data = calculateTotal(viewMode);
          return (
            <View style={styles.resultBox}>
              <Text style={styles.total}>총합: ${data.total}</Text>
              <Text style={[styles.total, { color: 'red' }]}>돼지야(A): ${data.A}</Text>
              <Text style={[styles.total, { color: 'blue' }]}>홍대(B): ${data.B}</Text>
            </View>
          );
        })()
      )}

      {/* 사용자 지정 날짜 선택 */}
      {viewMode === 'custom' && (
        <View>
          <Text style={styles.subHeader}>시작일과 종료일 선택</Text>
          <Calendar
            onDayPress={(day) => {
              if (!startDate || (startDate && endDate)) {
                setStartDate(day.dateString);
                setEndDate('');
              } else {
                setEndDate(day.dateString);
              }
            }}
            markedDates={{
              ...(startDate && { [startDate]: { selected: true, selectedColor: 'green' } }),
              ...(endDate && { [endDate]: { selected: true, selectedColor: 'red' } }),
            }}
          />
          <Text style={styles.range}>
            선택된 범위: {startDate} ~ {endDate}
          </Text>
          {startDate && endDate && (() => {
            const data = calculateCustomTotal();
            return (
              <View style={styles.resultBox}>
                <Text style={styles.total}>총합: ${data.total}</Text>
                <Text style={[styles.total, { color: 'red' }]}>돼지야(A): ${data.A}</Text>
                <Text style={[styles.total, { color: 'blue' }]}>홍대(B): ${data.B}</Text>
              </View>
            );
          })()}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  subHeader: { fontSize: 16, fontWeight: '500', marginTop: 10 },
  total: { fontSize: 18, fontWeight: 'bold', marginTop: 10 },
  range: { fontSize: 14, marginTop: 10 },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  resultBox: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
  },
});
