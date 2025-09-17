// app/(tabs)/history.jsx
import FontAwesome from '@expo/vector-icons/FontAwesome';
import DateTimePicker from '@react-native-community/datetimepicker';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView, // BARU: Import
  Platform, // BARU: Import
  StyleSheet,
  Text,
  TextInput, // BARU: Import
  TouchableOpacity,
  View,
} from 'react-native';
import { useExpenses } from '../../hooks/useExpenses';

// Palet Warna (Tidak berubah)
const palette = {
  background: '#f0f2f5',
  surface: '#ffffff',
  primary: '#16a085',
  primaryDark: '#117e68',
  textPrimary: '#2c3e50',
  textSecondary: '#8e9eab',
  red: '#e74c3c',
  border: '#dfe4ea',
};

// Fungsi helper (Tidak berubah)
const getIconForDescription = (description) => {
  const desc = description.toLowerCase();
  if (desc.includes('kopi') || desc.includes('coffee')) return 'coffee';
  if (desc.includes('makan')) return 'cutlery';
  if (desc.includes('transport')) return 'car';
  if (desc.includes('belanja')) return 'shopping-cart';
  if (desc.includes('tagihan')) return 'bolt';
  return 'money';
};

const formatNumber = (value) => {
  if (!value) return '';
  const cleanValue = String(value).replace(/[^0-9]/g, '');
  return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const unformatNumber = (formattedValue) => {
  return String(formattedValue).replace(/\./g, '');
};

// Komponen Header Paginasi (Tidak berubah)
const PaginationHeader = ({ currentDate, onPrev, onNext, isNextDisabled, dailyTotal, onDatePress }) => (
  <View style={styles.headerCard}>
    <View style={styles.paginationContainer}>
      <TouchableOpacity
        onPress={onPrev}
        style={styles.arrowButton}
      >
        <FontAwesome
          name="chevron-left"
          size={20}
          color={palette.primary}
        />
      </TouchableOpacity>
      <TouchableOpacity onPress={onDatePress}>
        <Text style={styles.paginationDate}>{currentDate.toLocaleDateString('id-ID', { weekday: 'short', month: 'long', day: 'numeric' })}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        onPress={onNext}
        disabled={isNextDisabled}
        style={styles.arrowButton}
      >
        <FontAwesome
          name="chevron-right"
          size={20}
          color={isNextDisabled ? '#ccc' : palette.primary}
        />
      </TouchableOpacity>
    </View>
    <View style={styles.totalContainer}>
      <Text style={styles.totalLabel}>Total Pengeluaran pada tanggal ini:</Text>
      <Text style={styles.totalAmount}>Rp {(dailyTotal || 0).toLocaleString('id-ID')}</Text>
    </View>
  </View>
);

export default function HistoryPage() {
  // DIUBAH: Ambil semua fungsi yang dibutuhkan
  const { expenses, isLoading, refreshExpenses, handleAddExpense, handleUpdateExpense, handleDeleteExpense } = useExpenses();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // BARU: State untuk form input baru di halaman ini
  const [newDescription, setNewDescription] = useState('');
  const [newAmount, setNewAmount] = useState('');

  useFocusEffect(
    useCallback(() => {
      refreshExpenses();
      setCurrentDate(new Date());
    }, [])
  );

  const dailyInfo = useMemo(() => {
    const dateString = currentDate.toISOString().split('T')[0];
    const dailyExpenses = expenses.filter((expense) => expense.date === dateString);
    const total = dailyExpenses.reduce((sum, item) => sum + item.amount, 0);
    return { list: dailyExpenses, total };
  }, [expenses, currentDate]);

  // Fungsi navigasi hari (tidak berubah)
  const handlePreviousDay = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() - 1);
    setCurrentDate(newDate);
  };
  const handleNextDay = () => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + 1);
    if (newDate > new Date()) return;
    setCurrentDate(newDate);
  };
  const onChangeDate = (event, selectedDate) => {
    setShowDatePicker(false);
    if (selectedDate) {
      setCurrentDate(selectedDate);
    }
  };

  // BARU: Fungsi untuk menangani penambahan pengeluaran dari halaman ini
  const handleAddNewExpense = () => {
    if (!newDescription || !newAmount) {
      Alert.alert('Input Tidak Lengkap', 'Mohon isi deskripsi dan jumlah.');
      return;
    }
    // Panggil handleAddExpense dengan tanggal yang sedang aktif (currentDate)
    handleAddExpense(newDescription, unformatNumber(newAmount), currentDate);
    // Kosongkan form setelah berhasil
    setNewDescription('');
    setNewAmount('');
  };

  // Fungsi Edit dan Hapus (Tidak berubah dari sebelumnya)
  const confirmDelete = (id) => {
    Alert.alert('Hapus Pengeluaran', 'Apakah Anda yakin?', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', onPress: () => handleDeleteExpense(id), style: 'destructive' },
    ]);
  };
  const handleLongPress = (item) => {
    Alert.alert('Pilih Aksi', `Aksi untuk "${item.description}"`, [
      { text: 'Edit', onPress: () => Alert.alert('Fitur Edit', 'Fitur edit akan diimplementasikan nanti.') }, // Placeholder
      { text: 'Hapus', onPress: () => confirmDelete(item.id), style: 'destructive' },
      { text: 'Batal', style: 'cancel' },
    ]);
  };

  const isToday = currentDate.toDateString() === new Date().toDateString();

  const renderItem = ({ item }) => (
    <TouchableOpacity
      onLongPress={() => handleLongPress(item)}
      activeOpacity={0.7}
    >
      <View style={styles.itemContainer}>
        <View style={styles.itemIconContainer}>
          <FontAwesome
            name={getIconForDescription(item.description)}
            size={20}
            color={palette.primary}
          />
        </View>
        <View style={styles.itemTextContainer}>
          <Text style={styles.itemDesc}>{item.description}</Text>
        </View>
        <Text style={styles.itemAmount}>-Rp {(item.amount || 0).toLocaleString('id-ID')}</Text>
      </View>
    </TouchableOpacity>
  );

  // BARU: Komponen Form untuk menambah pengeluaran
  const AddExpenseForm = () => (
    <View style={styles.addFormContainer}>
      <Text style={styles.addFormTitle}>Tambah Pengeluaran Baru</Text>
      <TextInput
        style={styles.input}
        placeholder="Deskripsi (e.g., Makan siang)"
        value={newDescription}
        onChangeText={setNewDescription}
      />
      <TextInput
        style={styles.input}
        placeholder="Jumlah (e.g., 50.000)"
        value={formatNumber(newAmount)}
        onChangeText={(text) => setNewAmount(unformatNumber(text))}
        keyboardType="numeric"
      />
      <TouchableOpacity onPress={handleAddNewExpense}>
        <LinearGradient
          colors={[palette.primary, palette.primaryDark]}
          style={styles.button}
        >
          <Text style={styles.buttonText}>Tambah ke Tanggal Ini</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  return (
    // DIUBAH: Bungkus dengan KeyboardAvoidingView
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={palette.primary}
          style={{ flex: 1 }}
        />
      ) : (
        <FlatList
          data={dailyInfo.list}
          renderItem={renderItem}
          keyExtractor={(item) => item.id.toString()}
          ListHeaderComponent={
            <PaginationHeader
              currentDate={currentDate}
              onPrev={handlePreviousDay}
              onNext={handleNextDay}
              isNextDisabled={isToday}
              dailyTotal={dailyInfo.total}
              onDatePress={() => setShowDatePicker(true)}
            />
          }
          // DIUBAH: Tambahkan form di bagian bawah list
          ListFooterComponent={<AddExpenseForm />}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>Tidak ada pengeluaran pada tanggal ini.</Text>
            </View>
          }
          contentContainerStyle={{ paddingHorizontal: 16 }}
        />
      )}

      {showDatePicker && (
        <DateTimePicker
          value={currentDate}
          mode="date"
          display="default"
          onChange={onChangeDate}
          maximumDate={new Date()}
        />
      )}
    </KeyboardAvoidingView>
  );
}

// DIUBAH: Tambahkan style untuk form baru
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
  },
  headerCard: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    marginTop: 16, // Ubah dari marginVertical agar tidak ada jarak aneh di atas
    shadowColor: '#95a5a6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  paginationDate: {
    fontSize: 16,
    fontWeight: 'bold',
    color: palette.textPrimary,
  },
  arrowButton: {
    padding: 8,
  },
  totalContainer: {
    padding: 16,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    color: palette.textSecondary,
  },
  totalAmount: {
    fontSize: 28,
    fontWeight: 'bold',
    color: palette.primary,
    marginTop: 4,
  },
  itemContainer: {
    backgroundColor: palette.surface,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  itemTextContainer: {
    flex: 1,
  },
  itemDesc: {
    fontSize: 16,
    fontWeight: '500',
    color: palette.textPrimary,
  },
  itemAmount: {
    fontSize: 16,
    color: palette.red,
    fontWeight: '600',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40, // Beri jarak agar tidak terlalu mepet
  },
  emptyText: {
    fontSize: 16,
    color: palette.textSecondary,
  },
  // BARU: Styles untuk form tambah
  addFormContainer: {
    marginTop: 24,
    padding: 16,
    backgroundColor: palette.surface,
    borderRadius: 16,
    marginBottom: 40, // Beri jarak bawah
  },
  addFormTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: palette.textPrimary,
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.background,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 16,
    color: palette.textPrimary,
  },
  button: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
