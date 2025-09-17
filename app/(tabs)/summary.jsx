// app/(tabs)/summary.jsx
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { LinearGradient } from 'expo-linear-gradient';
import * as Print from 'expo-print';
import { useFocusEffect } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { useExpenses } from '../../hooks/useExpenses';
import { getBudget, getMonthlySummary } from '../../models/database';

const screenWidth = Dimensions.get('window').width;

// Palet Warna Baru (Konsisten dengan index.jsx)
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

const BudgetInfo = ({ title, totalBudget, spent }) => {
  // Ambil tanggal bulan ini untuk ditampilkan
  const now = new Date();
  const options = { month: 'long', year: 'numeric' };
  const formattedMonth = now.toLocaleDateString('id-ID', options);

  // Ensure values are numbers and handle undefined cases
  const safeTotalBudget = totalBudget || 0;
  const safeSpent = spent || 0;

  if (safeTotalBudget <= 0) {
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Budget Bulanan</Text>
        <Text style={styles.textSecondary}>Budget belum diatur. Atur di tab Pengaturan.</Text>
      </View>
    );
  }

  const remaining = safeTotalBudget - safeSpent;
  const progress = safeTotalBudget > 0 ? safeSpent / safeTotalBudget : 0;
  const progressColor = progress > 0.85 ? palette.red : progress > 0.6 ? palette.yellow : palette.green;

  return (
    <View style={styles.card}>
      <Text style={styles.month}>Laporan Bulan Ini : {formattedMonth}</Text>
      <Text style={[styles.cardSubtitle, { color: palette.textSecondary }]}>{title}</Text>

      <Text style={[styles.mainAmount, { color: remaining >= 0 ? palette.textPrimary : palette.red, fontSize: 28, textAlign: 'left' }]}>
        {remaining >= 0 ? `Sisa Rp ${remaining.toLocaleString('id-ID')}` : `Lewat Rp ${Math.abs(remaining).toLocaleString('id-ID')}`}
      </Text>

      <View style={styles.progressBarContainer}>
        <View style={[styles.progressBarFill, { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: progressColor }]} />
      </View>

      <Text style={styles.budgetDetail}>
        Terpakai: Rp {safeSpent.toLocaleString('id-ID')} dari Rp {safeTotalBudget.toLocaleString('id-ID')}
      </Text>
    </View>
  );
};

export default function MonthlyReportPage() {
  const { expenses } = useExpenses();
  const [summary, setSummary] = useState({ expenses: [], total: 0 });
  const [budgetConfig, setBudgetConfig] = useState({ type: 'weekly', value: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [chartData, setChartData] = useState(null);

  useFocusEffect(
    useCallback(() => {
      const fetchPageData = async () => {
        try {
          setIsLoading(true);
          const now = new Date();
          const savedBudget = await getBudget();
          const expenseData = await getMonthlySummary(now.getFullYear(), now.getMonth() + 1);
          setBudgetConfig(savedBudget || { type: 'weekly', value: 0 });
          setSummary(expenseData || { expenses: [], total: 0 });

          const weeklyTotals = [0, 0, 0, 0, 0];
          if (expenseData && expenseData.expenses) {
            expenseData.expenses.forEach((expense) => {
              const weekOfMonth = Math.floor((new Date(expense.date).getDate() - 1) / 7);
              if (weekOfMonth >= 0 && weekOfMonth < 5) {
                weeklyTotals[weekOfMonth] += expense.amount || 0;
              }
            });
          }
          setChartData({
            labels: ['Mgg 1', 'Mgg 2', 'Mgg 3', 'Mgg 4', 'Mgg 5'],
            datasets: [{ data: weeklyTotals.map((val) => val / 1000) }],
          });
        } catch (error) {
          console.error('Gagal memuat data halaman summary:', error);
          Alert.alert('Error', 'Tidak dapat memuat data.');
        } finally {
          setIsLoading(false);
        }
      };
      fetchPageData();
    }, [])
  );

  const monthlyInfo = useMemo(() => {
    if (!budgetConfig || budgetConfig.value <= 0) return { budget: 0 };
    let monthlyBudget = 0;
    if (budgetConfig.type === 'monthly') {
      monthlyBudget = budgetConfig.value;
    } else {
      const now = new Date();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      monthlyBudget = Math.round((budgetConfig.value / 7) * daysInMonth);
    }
    return { budget: monthlyBudget };
  }, [budgetConfig, summary.total]);

  const generatePdf = async () => {
    const expensesToReport = summary.expenses || [];
    if (expensesToReport.length === 0) {
      Alert.alert('Info', 'Tidak ada data pengeluaran bulan ini untuk dilaporkan.');
      return;
    }
    const totalSpent = summary.total || 0;
    const now = new Date();
    const monthName = now.toLocaleString('id-ID', { month: 'long', year: 'numeric' });
    const htmlContent = `
      <html>
        <body style="font-family: Arial, sans-serif; margin: 40px;">
          <h1 style="color: #2c3e50;">Laporan Pengeluaran Bulanan</h1>
          <p style="color: #8e9eab;">Periode: ${monthName}</p>
          <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <thead style="background-color: #f0f2f5;">
              <tr>
                <th style="border: 1px solid #dfe4ea; padding: 10px; text-align: left;">Tanggal</th>
                <th style="border: 1px solid #dfe4ea; padding: 10px; text-align: left;">Deskripsi</th>
                <th style="border: 1px solid #dfe4ea; padding: 10px; text-align: left;">Jumlah</th>
              </tr>
            </thead>
            <tbody>
              ${expensesToReport
                .map(
                  (expense) => `
                <tr>
                  <td style="border: 1px solid #dfe4ea; padding: 10px;">${expense.date || ''}</td>
                  <td style="border: 1px solid #dfe4ea; padding: 10px;">${expense.description || ''}</td>
                  <td style="border: 1px solid #dfe4ea; padding: 10px;">Rp ${(expense.amount || 0).toLocaleString('id-ID')}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
          <p style="font-weight: bold; font-size: 1.2em; margin-top: 20px; text-align: right;">
            Total Pengeluaran: Rp ${totalSpent.toLocaleString('id-ID')}
          </p>
        </body>
      </html>
    `;
    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Error', `Fitur sharing tidak tersedia di perangkat Anda.`);
        return;
      }
      await Sharing.shareAsync(uri, { dialogTitle: 'Simpan atau Bagikan Laporan Bulanan' });
    } catch (error) {
      Alert.alert('Error', 'Gagal membuat laporan PDF.');
      console.error(error);
    }
  };

  const chartConfig = {
    backgroundColor: palette.surface,
    backgroundGradientFrom: palette.surface,
    backgroundGradientTo: palette.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(22, 160, 133, ${opacity})`, // Menggunakan primary palette
    labelColor: (opacity = 1) => `rgba(44, 62, 80, ${opacity})`, // Menggunakan textPrimary palette
    style: { borderRadius: 12 },
    propsForDots: { r: '6', strokeWidth: '2', stroke: palette.primary },
  };

  return (
    <ScrollView style={styles.container}>
      {isLoading ? (
        <ActivityIndicator
          size="large"
          color={palette.primary}
        />
      ) : (
        <>
          <BudgetInfo
            title="Budget Bulanan (Estimasi)"
            totalBudget={monthlyInfo.budget}
            spent={summary.total}
          />

          <View style={styles.card}>
            <Text style={[styles.cardTitle, { marginBottom: 8 }]}>Total Pengeluaran</Text>
            <Text style={styles.mainAmount}>Rp {(summary.total || 0).toLocaleString('id-ID')}</Text>
          </View>

          <View style={styles.card}>
            <Text style={[styles.cardTitle, { marginBottom: 8 }]}>Grafik Pengeluaran Mingguan</Text>

            {chartData && (
              <LineChart
                data={chartData}
                width={screenWidth - 64}
                height={220}
                yAxisLabel="Rp"
                yAxisSuffix="k"
                yAxisInterval={1}
                chartConfig={chartConfig}
                bezier
                style={styles.chart}
                fromZero={true}
              />
            )}
          </View>

          <TouchableOpacity onPress={generatePdf}>
            <LinearGradient
              colors={[palette.primary, palette.primaryDark]}
              style={styles.downloadButton}
            >
              <FontAwesome
                name="download"
                size={18}
                color="white"
                style={{ marginRight: 10 }}
              />
              <Text style={styles.downloadButtonText}>Unduh Laporan Bulanan</Text>
            </LinearGradient>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: palette.background, padding: 16 },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 16, textAlign: 'center', color: palette.textPrimary },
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
  month: {
    fontSize: 14,
    color: palette.textPrimary,
    marginBottom: 4,
    fontWeight: 'bold',
  },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: palette.textPrimary },
  cardSubtitle: {
    fontSize: 14,
    color: palette.textSecondary,
    marginBottom: 8,
  },
  mainAmount: { fontSize: 32, fontWeight: 'bold', color: palette.primary, textAlign: 'center' },
  chart: { marginTop: 8, alignSelf: 'center' },
  progressBarContainer: { height: 10, backgroundColor: palette.border, borderRadius: 5, overflow: 'hidden', marginVertical: 12 },
  progressBarFill: { height: '100%', borderRadius: 5 },
  budgetDetail: { fontSize: 12, color: palette.textSecondary, textAlign: 'center' },
  textSecondary: { color: palette.textSecondary },
  downloadButton: {
    padding: 14,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 8,
    marginBottom: 24,
  },
  downloadButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
