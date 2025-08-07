import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Button,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Calendar } from 'react-native-calendars';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

type TipEntry = {
  date: string;
  restaurant: 'A' | 'B';
  tip: number;
};

export default function HomeScreen({ navigation }: Props) {
  const [restaurant, setRestaurant] = useState<'A' | 'B'>('A');
  const [tipAmount, setTipAmount] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [tipData, setTipData] = useState<Record<string, TipEntry[]>>({});

  const toDate = (dateStr: string) => new Date(dateStr + 'T00:00:00');

  const getWeekStart = (date: Date) => {
    const copy = new Date(date);
    copy.setDate(copy.getDate() - copy.getDay());
    return copy;
  };

  const getTotalTips = (targetDate: Date, range: 'week' | 'month') => {
    let total = 0;
    for (const date in tipData) {
      const entryDate = toDate(date);
      const entries = tipData[date];

      if (range === 'week') {
        const startOfWeek = getWeekStart(targetDate);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);

        if (entryDate >= startOfWeek && entryDate <= endOfWeek) {
          total += entries.reduce((sum, e) => sum + e.tip, 0);
        }
      }

      if (range === 'month') {
        if (
          entryDate.getFullYear() === targetDate.getFullYear() &&
          entryDate.getMonth() === targetDate.getMonth()
        ) {
          total += entries.reduce((sum, e) => sum + e.tip, 0);
        }
      }
    }

    return total.toFixed(2);
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const json = await AsyncStorage.getItem('@tips');
        if (json) {
          setTipData(JSON.parse(json));
        }
      } catch (e) {
        console.log('불러오기 실패:', e);
      }
    };
    loadData();
  }, []);

  const handleSave = async () => {
    if (!selectedDate || !tipAmount) {
      Alert.alert('입력 오류', '날짜와 팁 금액을 모두 입력해주세요.');
      return;
    }

    const entry: TipEntry = {
      date: selectedDate,
      restaurant,
      tip: parseFloat(tipAmount),
    };

    const updatedData = { ...tipData };

    if (!updatedData[selectedDate]) {
      updatedData[selectedDate] = [];
    }

    const existingIndex = updatedData[selectedDate].findIndex(
      (e) => e.restaurant === restaurant
    );

    if (existingIndex !== -1) {
      updatedData[selectedDate][existingIndex] = entry;
    } else {
      updatedData[selectedDate].push(entry);
    }

    try {
      await AsyncStorage.setItem('@tips', JSON.stringify(updatedData));
      setTipData(updatedData);
      setTipAmount('');
      setSelectedDate('');
      Alert.alert('성공', '팁 기록이 저장되었습니다!');
    } catch (e) {
      console.log('저장 실패:', e);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={180}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>💰 팁 기록 앱</Text>

        <Calendar
          onDayPress={(day) => setSelectedDate(day.dateString)}
          dayComponent={({ date, state }) => {
            if (!date) return null;

            const dateStr = date.dateString;
            const entries = tipData[dateStr];
            const hasA = entries?.some((e) => e.restaurant === 'A');
            const hasB = entries?.some((e) => e.restaurant === 'B');
            const totalTip = entries?.reduce((sum, e) => sum + e.tip, 0) || 0;

            let tipColor = 'gray';
            if (hasA && !hasB) tipColor = 'red';
            else if (!hasA && hasB) tipColor = 'blue';
            else if (hasA && hasB) tipColor = 'purple';

            const isSelected = selectedDate === dateStr;

            return (
              <TouchableOpacity onPress={() => setSelectedDate(dateStr)}>
                <View style={{ alignItems: 'center', padding: 4, backgroundColor: isSelected ? '#4CAF50' : 'transparent', borderRadius: 6 }}>
                  <Text style={{ color: state === 'disabled' ? 'gray' : 'black' }}>{date.day}</Text>
                  {entries && (
                    <Text style={{ fontSize: 10, color: tipColor }}>${totalTip.toFixed(2)}</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          }}
        />

        {selectedDate && (
          <View>
            <Text style={styles.label}>식당 선택:</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={restaurant}
                onValueChange={(itemValue) => setRestaurant(itemValue as 'A' | 'B')}
                style={[styles.picker, Platform.OS === 'ios' && { height: 200 }]}
                mode="dropdown"
              >
                <Picker.Item label="돼지야" value="A" key="A" />
                <Picker.Item label="홍대" value="B" key="B" />
              </Picker>
            </View>
          </View>
        )}

        <View style={styles.form}>
          <Text style={styles.label}>
            선택한 날짜: {selectedDate || '날짜를 선택하세요'}
          </Text>

          <Text style={styles.label}>팁 금액 ($):</Text>
          <TextInput
            style={[styles.input, { marginBottom: 20 }]}
            keyboardType="numeric"
            value={tipAmount}
            onChangeText={setTipAmount}
            placeholder="예: 50"
          />

          <View style={{ marginBottom: 20 }}>
            <Button title="저장하기" onPress={handleSave} />
          </View>

          <View style={styles.summaryBox}>
            <Text style={styles.summaryTitle}>📊 통계</Text>
            {selectedDate && (
              <>
                <Text style={styles.summaryItem}>
                  선택한 날짜 기준 주간 총합: ${getTotalTips(toDate(selectedDate), 'week')}
                </Text>
                <Text style={styles.summaryItem}>
                  선택한 날짜 기준 월간 총합: ${getTotalTips(toDate(selectedDate), 'month')}
                </Text>
              </>
            )}
            <Text style={styles.summaryItem}>
              오늘 기준 주간 총합: ${getTotalTips(new Date(), 'week')}
            </Text>
            <Text style={styles.summaryItem}>
              오늘 기준 월간 총합: ${getTotalTips(new Date(), 'month')}
            </Text>
          </View>

          <Button title="📊 통계 페이지로 이동" onPress={() => navigation.navigate('Stats')} />

          {tipData[selectedDate]?.length > 0 && (
            <View style={styles.historyBox}>
              <Text style={styles.historyTitle}>📌 팁 내역</Text>
              {tipData[selectedDate].map((entry, index) => (
                <Text key={index} style={styles.historyItem}>
                  ✅ {entry.restaurant === 'A' ? '돼지야' : '홍대'}: ${entry.tip.toFixed(2)}
                </Text>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
    padding: 20,
    paddingBottom: 100,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  form: {
    marginTop: 20,
  },
  label: {
    fontSize: 16,
    marginVertical: 8,
  },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 16,
    overflow: 'hidden',
  },
  picker: {
    height: 50,
    width: '100%',
    backgroundColor: '#fff',
    color: 'black',
  },
  input: {
    borderWidth: 1,
    padding: 10,
    borderRadius: 5,
  },
  summaryBox: {
    marginTop: 20,
    padding: 15,
    backgroundColor: '#e8f5e9',
    borderRadius: 10,
  },
  summaryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  summaryItem: {
    fontSize: 16,
    marginBottom: 5,
  },
  historyBox: {
    marginTop: 30,
    padding: 15,
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
  },
  historyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  historyItem: {
    fontSize: 16,
    marginBottom: 5,
  },
});
