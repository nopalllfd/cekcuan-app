// app/(tabs)/settings.jsx
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { getBudget, saveBudget } from '../../models/database';

// Palet Warna KONSISTEN dengan semua halaman
const palette = {
  background: '#f0f2f5',
  surface: '#ffffff',
  primary: '#16a085',
  primaryDark: '#117e68',
  textPrimary: '#2c3e50',
  textSecondary: '#8e9eab',
  green: '#27ae60',
  yellow: '#f39c12',
  red: '#e74c3c',
  border: '#dfe4ea',
};

const RadioOption = ({ label, selected, onPress }) => (
  <TouchableOpacity
    style={styles.optionContainer}
    onPress={onPress}
  >
    <View style={styles.radioCircle}>{selected && <View style={styles.radioDot} />}</View>
    <Text style={styles.optionLabel}>{label}</Text>
  </TouchableOpacity>
);

const formatNumber = (value) => {
  if (!value) return '';
  const cleanValue = String(value).replace(/[^0-9]/g, '');
  return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const unformatNumber = (formattedValue) => {
  return String(formattedValue).replace(/\./g, '');
};

export default function SettingsPage() {
  const [budgetType, setBudgetType] = useState('weekly');
  const [budgetValue, setBudgetValue] = useState('0');
  const [savingsGoal, setSavingsGoal] = useState('0');
  const [isLoaded, setIsLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      const loadData = async () => {
        const savedData = await getBudget();
        setBudgetType(savedData.type || 'weekly');
        setBudgetValue(String(savedData.value || '0'));
        setSavingsGoal(String(savedData.savingsGoal || '0'));
        setIsLoaded(true);
      };
      loadData();
    }, [])
  );

  const handleSave = async () => {
    const numericBudget = parseFloat(unformatNumber(budgetValue)) || 0;
    const numericSavings = parseFloat(unformatNumber(savingsGoal)) || 0;

    if (numericBudget <= 0) {
      Alert.alert('Error', 'Budget tidak boleh 0.');
      return;
    }

    await saveBudget({
      type: budgetType,
      value: numericBudget,
      savingsGoal: numericSavings,
    });

    Alert.alert('Sukses', `Pengaturan berhasil disimpan!`);
  };

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: palette.background }}>
        <ActivityIndicator
          size="large"
          color={palette.primary}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Atur Budget Utama</Text>
        <Text style={styles.label}>Pilih Tipe Budget</Text>
        <View style={styles.optionsWrapper}>
          <RadioOption
            label="Mingguan"
            selected={budgetType === 'weekly'}
            onPress={() => setBudgetType('weekly')}
          />
          <RadioOption
            label="Bulanan"
            selected={budgetType === 'monthly'}
            onPress={() => setBudgetType('monthly')}
          />
        </View>
        <Text style={styles.label}>{`Masukkan Budget ${budgetType === 'weekly' ? 'Mingguan' : 'Bulanan'}`}</Text>
        <TextInput
          style={styles.input}
          value={formatNumber(budgetValue)}
          onChangeText={(text) => setBudgetValue(unformatNumber(text))}
          keyboardType="numeric"
          placeholder={`e.g., ${budgetType === 'weekly' ? '350.000' : '1.500.000'}`}
          placeholderTextColor={palette.textSecondary}
        />
      </View>

      {/* KARTU BARU UNTUK PENGATURAN TARGET TABUNGAN */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Atur Target Tabungan Bulanan</Text>
        <Text style={styles.label}>Masukkan Target Tabungan</Text>
        <TextInput
          style={styles.input}
          value={formatNumber(savingsGoal)}
          onChangeText={(text) => setSavingsGoal(unformatNumber(text))}
          keyboardType="numeric"
          placeholder="e.g., 500.000"
          placeholderTextColor={palette.textSecondary}
        />
      </View>

      <TouchableOpacity
        onPress={handleSave}
        disabled={!budgetValue || parseFloat(unformatNumber(budgetValue)) <= 0}
      >
        <LinearGradient
          colors={[palette.primary, palette.primaryDark]}
          style={[styles.button, (!budgetValue || parseFloat(unformatNumber(budgetValue)) <= 0) && styles.buttonDisabled]}
        >
          <Text style={styles.buttonText}>Simpan Pengaturan</Text>
        </LinearGradient>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
    color: palette.textPrimary,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16, // Tambahkan margin di sini
    shadowColor: '#95a5a6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: palette.textPrimary,
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
    color: palette.textSecondary,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 16,
    fontSize: 16,
    color: palette.textPrimary,
  },
  button: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 8, // Berikan sedikit jarak dari card di atasnya
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  optionsWrapper: {
    marginBottom: 20,
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  radioCircle: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  radioDot: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: palette.primary,
  },
  optionLabel: {
    fontSize: 16,
    color: palette.textPrimary,
  },
});
