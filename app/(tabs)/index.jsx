import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, LayoutAnimation, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, UIManager, View } from 'react-native';
import { useExpenses } from '../../hooks/useExpenses';
import { getBudget } from '../../models/database';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// Palet Warna Baru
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
  overlay: 'rgba(0, 0, 0, 0.5)',
};

const formatNumber = (value) => {
  if (!value) return '';
  const cleanValue = String(value).replace(/[^0-9]/g, '');
  return cleanValue.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

const unformatNumber = (formattedValue) => {
  return String(formattedValue).replace(/\./g, '');
};

const getIconForDescription = (description) => {
  const desc = description.toLowerCase();
  if (desc.includes('kopi') || desc.includes('coffee')) return 'coffee';
  if (desc.includes('makan') || desc.includes('warteg') || desc.includes('nasi') || desc.includes('sushi') || desc.includes('mie')) return 'cutlery';
  if (desc.includes('transport') || desc.includes('bensin') || desc.includes('gojek') || desc.includes('parkir')) return 'car';
  if (desc.includes('belanja') || desc.includes('supermarket') || desc.includes('toko')) return 'shopping-cart';
  if (desc.includes('tagihan') || desc.includes('listrik') || desc.includes('internet')) return 'bolt';
  return 'money';
};

const BudgetInfo = ({ totalBudget, spent }) => {
  const today = new Date();
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  const formattedDate = today.toLocaleDateString('id-ID', options);

  if (totalBudget <= 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Budget Harian</Text>
        <Text style={styles.textSecondary}>Budget belum diatur. Atur di tab Pengaturan.</Text>
      </View>
    );
  }

  const remaining = totalBudget - spent;
  const progress = totalBudget > 0 ? spent / totalBudget : 0;
  const progressColor = progress > 0.85 ? palette.red : progress > 0.6 ? palette.yellow : palette.green;

  return (
    <View style={styles.card}>
      <Text style={styles.day}>Hari ini adalah : {formattedDate}</Text>
      <Text style={styles.cardSubtitle}>Budget Harian (Estimasi)</Text>

      <Text
        style={[
          styles.mainAmount,
          {
            color: remaining >= 0 ? palette.textPrimary : palette.red,
            fontSize: 28,
            textAlign: 'left',
          },
        ]}
      >
        {remaining >= 0 ? `Sisa Rp ${remaining.toLocaleString('id-ID')}` : `Lewat Rp ${Math.abs(remaining).toLocaleString('id-ID')}`}
      </Text>

      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBarFill,
            {
              width: `${Math.min(progress * 100, 100)}%`,
              backgroundColor: progressColor,
            },
          ]}
        />
      </View>

      <Text style={styles.budgetDetail}>
        Terpakai: Rp {spent.toLocaleString('id-ID')} dari Rp {totalBudget.toLocaleString('id-ID')}
      </Text>
    </View>
  );
};

// Modal untuk Edit
const EditExpenseModal = ({ visible, onClose, onSave, expense }) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (expense) {
      setDescription(expense.description);
      setAmount(formatNumber(expense.amount));
    }
  }, [expense]);

  const handleSave = () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Mohon isi semua field');
      return;
    }
    onSave(description, unformatNumber(amount));
    setDescription('');
    setAmount('');
  };

  const handleClose = () => {
    setDescription('');
    setAmount('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Pengeluaran</Text>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeButton}
            >
              <FontAwesome
                name="times"
                size={20}
                color={palette.textSecondary}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <Text style={styles.inputLabel}>Deskripsi</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Deskripsi pengeluaran"
              value={description}
              onChangeText={setDescription}
            />

            <Text style={styles.inputLabel}>Jumlah</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Jumlah (e.g., 25.000)"
              value={formatNumber(amount)}
              onChangeText={(text) => setAmount(unformatNumber(text))}
              keyboardType="numeric"
            />
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={handleSave}>
              <LinearGradient
                colors={[palette.primary, palette.primaryDark]}
                style={styles.saveButton}
              >
                <Text style={styles.saveButtonText}>Simpan</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function HomePage() {
  const { expenses, isLoading, handleAddExpense, handleUpdateExpense, handleDeleteExpense } = useExpenses();
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [budgetConfig, setBudgetConfig] = useState({ type: 'weekly', value: 0 });
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  useFocusEffect(
    useCallback(() => {
      const loadBudget = async () => setBudgetConfig(await getBudget());
      loadBudget();
    }, [])
  );

  const dailyInfo = useMemo(() => {
    let dailyBudget = 0;
    if (budgetConfig.value > 0) {
      if (budgetConfig.type === 'weekly') {
        dailyBudget = Math.round(budgetConfig.value / 7);
      } else {
        const now = new Date();
        const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        dailyBudget = Math.round(budgetConfig.value / daysInMonth);
      }
    }
    const todayString = new Date().toISOString().split('T')[0];
    const todayExpensesList = expenses.filter((e) => e.date === todayString);
    const todaySpent = todayExpensesList.reduce((sum, e) => sum + e.amount, 0);
    return { budget: dailyBudget, spent: todaySpent, list: todayExpensesList };
  }, [expenses, budgetConfig]);

  const toggleFormVisibility = (visible) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsFormVisible(visible);
  };

  const onAddPress = () => {
    if (!description || !amount) {
      Alert.alert('Error', 'Mohon isi semua field');
      return;
    }
    handleAddExpense(description, unformatNumber(amount));
    setDescription('');
    setAmount('');
    toggleFormVisibility(false);
  };

  const onEditPress = (item) => {
    setEditingExpense(item);
    setEditModalVisible(true);
  };

  const onSaveEdit = (newDescription, newAmount) => {
    handleUpdateExpense(editingExpense.id, newDescription, newAmount);
    setEditModalVisible(false);
    setEditingExpense(null);
  };

  const onDeletePress = (item) => {
    Alert.alert('Konfirmasi Hapus', `Apakah Anda yakin ingin menghapus pengeluaran "${item.description}" sebesar Rp ${item.amount.toLocaleString('id-ID')}?`, [
      {
        text: 'Batal',
        style: 'cancel',
      },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: () => handleDeleteExpense(item.id),
      },
    ]);
  };

  const renderExpenseItem = (item) => (
    <View
      key={item.id.toString()}
      style={styles.itemContainer}
    >
      <View style={styles.itemIconContainer}>
        <FontAwesome
          name={getIconForDescription(item.description)}
          size={20}
          color={palette.primary}
        />
      </View>

      <View style={styles.itemTextContainer}>
        <Text
          style={styles.itemDesc}
          numberOfLines={1}
        >
          {item.description}
        </Text>
        <Text style={styles.itemDate}>{item.date}</Text>
      </View>

      <View style={styles.itemActions}>
        <TouchableOpacity
          onPress={() => onEditPress(item)}
          style={styles.actionButton}
        >
          <FontAwesome
            name="pencil"
            size={18}
            color={palette.yellow}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onDeletePress(item)}
          style={styles.actionButton}
        >
          <FontAwesome
            name="trash"
            size={18}
            color={palette.red}
          />
        </TouchableOpacity>
      </View>

      <Text style={styles.itemAmount}>-Rp {item.amount.toLocaleString('id-ID')}</Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.keyboardAvoidingView}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 25}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <BudgetInfo
          totalBudget={dailyInfo.budget}
          spent={dailyInfo.spent}
        />

        <View style={styles.card}>
          <TouchableOpacity
            style={styles.formHeader}
            onPress={() => toggleFormVisibility(!isFormVisible)}
            activeOpacity={0.7}
          >
            <Text style={styles.cardTitle}>Catat Pengeluaran</Text>
            <FontAwesome
              name={isFormVisible ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={palette.textSecondary}
            />
          </TouchableOpacity>

          {isFormVisible && (
            <View style={styles.formContent}>
              <TextInput
                style={styles.input}
                placeholder="Deskripsi (e.g., Kopi pagi)"
                value={description}
                onChangeText={setDescription}
              />

              <TextInput
                style={styles.input}
                placeholder="Jumlah (e.g., 25.000)"
                value={formatNumber(amount)}
                onChangeText={(text) => setAmount(unformatNumber(text))}
                keyboardType="numeric"
              />

              <TouchableOpacity onPress={onAddPress}>
                <LinearGradient
                  colors={[palette.primary, palette.primaryDark]}
                  style={styles.button}
                >
                  <Text style={styles.buttonText}>Tambah</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.historyHeader}>
          <Text style={styles.sectionTitle}>Riwayat Hari Ini</Text>
          <Link
            href="/history"
            asChild
          >
            <Text style={styles.link}>Lihat Semua</Text>
          </Link>
        </View>

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color={palette.primary}
          />
        ) : dailyInfo.list.length > 0 ? (
          dailyInfo.list.map(renderExpenseItem)
        ) : (
          <Text style={styles.emptyText}>Belum ada pengeluaran hari ini.</Text>
        )}
      </ScrollView>

      <EditExpenseModal
        visible={editModalVisible}
        onClose={() => {
          setEditModalVisible(false);
          setEditingExpense(null);
        }}
        onSave={onSaveEdit}
        expense={editingExpense}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingView: { flex: 1 },
  container: { flexGrow: 1, padding: 16, backgroundColor: palette.background },
  pageTitle: { fontSize: 28, fontWeight: 'bold', color: palette.textPrimary, marginBottom: 16 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#95a5a6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 5,
  },
  day: { fontWeight: 'bold' },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: palette.textPrimary },
  cardSubtitle: { fontSize: 14, color: palette.textSecondary, marginBottom: 8 },
  budgetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  remainingText: { fontSize: 22, fontWeight: 'bold' },
  mainAmount: { fontSize: 32, fontWeight: 'bold', color: palette.primary, textAlign: 'center', marginTop: 8 },
  progressBarContainer: { height: 10, backgroundColor: palette.border, borderRadius: 5, overflow: 'hidden', marginVertical: 12 },
  progressBarFill: { height: '100%', borderRadius: 5 },
  budgetDetail: { fontSize: 12, color: palette.textSecondary, textAlign: 'center' },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  formContent: { marginTop: 16 },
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
  button: { padding: 14, borderRadius: 10, alignItems: 'center' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, paddingHorizontal: 4 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: palette.textPrimary },
  link: { color: palette.primary, fontSize: 14, fontWeight: '600' },
  itemContainer: {
    backgroundColor: palette.surface,
    padding: 12,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: palette.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemTextContainer: { flex: 1, marginLeft: 12 },
  itemDesc: { fontSize: 16, fontWeight: '500', color: palette.textPrimary },
  itemDate: { fontSize: 12, color: palette.textSecondary, marginTop: 2 },
  itemAmount: { fontSize: 16, color: palette.red, fontWeight: '600' },
  emptyText: { textAlign: 'center', marginTop: 20, fontSize: 14, color: palette.textSecondary },
  textSecondary: { color: palette.textSecondary },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  actionButton: {
    padding: 8,
    marginHorizontal: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: palette.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: palette.surface,
    borderRadius: 16,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: palette.textPrimary,
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: palette.textPrimary,
    marginBottom: 8,
  },
  modalInput: {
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
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  cancelButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginRight: 12,
  },
  cancelButtonText: {
    color: palette.textSecondary,
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
