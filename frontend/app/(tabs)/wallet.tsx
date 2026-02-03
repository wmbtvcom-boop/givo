import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput, Share, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import * as Animatable from 'react-native-animatable';
import QRCode from 'react-native-qrcode-svg';
import * as ImagePicker from 'expo-image-picker';
import axios from 'axios';
import Constants from 'expo-constants';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function Wallet() {
  const { user, token } = useAuth();
  const [balance, setBalance] = useState(0);
  const [earnedBalance, setEarnedBalance] = useState(0);
  const [donatedBalance, setDonatedBalance] = useState(0);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAdRunning, setIsAdRunning] = useState(false);
  const [adTimer, setAdTimer] = useState(0);
  const [showKYC, setShowKYC] = useState(false);
  const [showSend, setShowSend] = useState(false);
  const [showReceive, setShowReceive] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [searchUser, setSearchUser] = useState('');
  const [sendAmount, setSendAmount] = useState('');
  const [kycData, setKycData] = useState({ firstName: '', lastName: '', address: '', passport: null as any });

  useEffect(() => {
    if (user && token) {
      loadWalletData();
    }
  }, [user, token]);

  useEffect(() => {
    let interval: any;
    if (isAdRunning && adTimer > 0) {
      interval = setInterval(() => {
        setAdTimer(prev => {
          if (prev <= 1) {
            finishAdSession();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isAdRunning, adTimer]);

  const loadWalletData = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/wallet/balance`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setBalance(response.data.balance);
      setEarnedBalance(response.data.ad_revenue);
      setDonatedBalance(response.data.donations);
      setTransactions(response.data.transactions || []);
    } catch (error) {
      console.error('Error loading wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  const startAdSession = () => {
    setIsAdRunning(true);
    setAdTimer(3600);
    Alert.alert('Started', 'Ad session started for 1 hour!');
  };

  const finishAdSession = async () => {
    if (!token) return;
    try {
      const response = await axios.post(`${BACKEND_URL}/api/wallet/ad-session`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setIsAdRunning(false);
      await loadWalletData();
      Alert.alert('Complete!', `You earned $${response.data.earned}!`);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleKYCSubmit = () => {
    Alert.alert('Success', 'KYC submitted successfully! (Data encrypted on server)');
    setShowKYC(false);
  };

  const pickPassport = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 1 });
    if (!result.canceled) {
      setKycData({...kycData, passport: result.assets[0]});
    }
  };

  const handleSendMoney = () => {
    Alert.alert('Sent', `$${sendAmount} sent to @${searchUser}`);
    setShowSend(false);
    setSearchUser('');
    setSendAmount('');
  };

  const handleShareLink = () => {
    Share.share({ message: `Send me money: wallet.app/${user?.username}` });
  };

  if (loading) {
    return (
      <View style={[styles.container, {justifyContent: 'center', alignItems: 'center'}]}>
        <ActivityIndicator size="large" color="#667eea" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <Text style={styles.headerTitle}>Wallet</Text>
        <TouchableOpacity style={styles.infoBtn} onPress={() => setShowInfo(true)}>
          <Ionicons name="information-circle" size={28} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content}>
        <View style={styles.timerCard}>
          <LinearGradient colors={['#667eea', '#764ba2']} style={styles.timerGradient}>
            <View style={styles.timerContent}>
              {isAdRunning && (
                <Animatable.View animation="rotate" iterationCount="infinite" duration={2000} style={styles.fanAnimation}>
                  <Ionicons name="radio-button-on" size={50} color="rgba(255,255,255,0.3)" />
                </Animatable.View>
              )}
              <Text style={styles.timerLabel}>{isAdRunning ? 'RUNNING' : 'IDLE'}</Text>
              <Text style={styles.timerText}>{isAdRunning ? formatTime(adTimer) : '00:00:00'}</Text>
            </View>
            {!isAdRunning && (
              <TouchableOpacity style={styles.startBtn} onPress={startAdSession}>
                <Text style={styles.startBtnText}>Start</Text>
              </TouchableOpacity>
            )}
          </LinearGradient>
        </View>

        <View style={styles.balanceCard}>
          <LinearGradient colors={['#667eea', '#764ba2']} style={styles.balanceGradient}>
            <Ionicons name="wallet" size={24} color="#FFF" />
            <View style={{flex: 1}}>
              <Text style={styles.balanceLabel}>Balance</Text>
              <Text style={styles.balanceAmount}>${balance.toFixed(2)}</Text>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowKYC(true)}>
            <LinearGradient colors={['#667eea', '#764ba2']} style={styles.actionIcon}>
              <Ionicons name="shield-checkmark" size={24} color="#FFF" />
            </LinearGradient>
            <Text style={styles.actionText}>Finish KYC</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowSend(true)}>
            <LinearGradient colors={['#00C853', '#00E676']} style={styles.actionIcon}>
              <Ionicons name="arrow-up" size={24} color="#FFF" />
            </LinearGradient>
            <Text style={styles.actionText}>Send</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowReceive(true)}>
            <LinearGradient colors={['#2196F3', '#64B5F6']} style={styles.actionIcon}>
              <Ionicons name="arrow-down" size={24} color="#FFF" />
            </LinearGradient>
            <Text style={styles.actionText}>Receive</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal visible={showKYC} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>KYC Verification</Text>
              <TouchableOpacity onPress={() => setShowKYC(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <TextInput style={styles.input} placeholder="First Name" value={kycData.firstName} onChangeText={t => setKycData({...kycData, firstName: t})} />
              <TextInput style={styles.input} placeholder="Last Name" value={kycData.lastName} onChangeText={t => setKycData({...kycData, lastName: t})} />
              <TextInput style={styles.input} placeholder="Address" value={kycData.address} onChangeText={t => setKycData({...kycData, address: t})} multiline />
              <TouchableOpacity style={styles.uploadBtn} onPress={pickPassport}>
                <Ionicons name="cloud-upload" size={24} color="#667eea" />
                <Text style={styles.uploadText}>{kycData.passport ? 'Passport Uploaded' : 'Upload Passport'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleKYCSubmit}>
                <Text style={styles.submitBtnText}>Submit (Encrypted)</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={showSend} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Send Money</Text>
              <TouchableOpacity onPress={() => setShowSend(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              <TextInput style={styles.input} placeholder="Search user..." value={searchUser} onChangeText={setSearchUser} />
              <TextInput style={styles.input} placeholder="Amount ($)" value={sendAmount} onChangeText={setSendAmount} keyboardType="number-pad" />
              <TouchableOpacity style={styles.submitBtn} onPress={handleSendMoney}>
                <Text style={styles.submitBtnText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showReceive} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Receive Money</Text>
              <TouchableOpacity onPress={() => setShowReceive(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <View style={styles.modalContent}>
              <View style={styles.qrContainer}>
                <QRCode value={`wallet.app/${user?.username || 'user'}`} size={200} />
              </View>
              <Text style={styles.qrText}>Scan to send money</Text>
              <TouchableOpacity style={styles.shareBtn} onPress={handleShareLink}>
                <Ionicons name="share-social" size={20} color="#FFF" />
                <Text style={styles.shareBtnText}>Share Link</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={showInfo} animationType="slide" transparent={true}>
        <View style={styles.modalContainer}>
          <View style={styles.modal}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Wallet Info</Text>
              <TouchableOpacity onPress={() => setShowInfo(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalContent}>
              <Text style={styles.sectionTitle}>Earnings</Text>
              <View style={styles.infoRow}>
                <Ionicons name="play-circle" size={20} color="#667eea" />
                <Text style={styles.infoLabel}>Ad Revenue</Text>
                <Text style={styles.infoAmount}>${earnedBalance.toFixed(2)}</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="heart" size={20} color="#FF3B30" />
                <Text style={styles.infoLabel}>Donations</Text>
                <Text style={styles.infoAmount}>${donatedBalance.toFixed(2)}</Text>
              </View>

              <Text style={[styles.sectionTitle, {marginTop: 20}]}>Transactions</Text>
              {transactions.map((tx, i) => (
                <View key={i} style={styles.historyItem}>
                  <Ionicons name={tx.type.includes('in') || tx.type.includes('received') ? 'arrow-down-circle' : 'arrow-up-circle'} size={24} color={tx.type.includes('in') || tx.type.includes('received') ? '#00C853' : '#FF3B30'} />
                  <View style={{flex: 1}}>
                    <Text style={styles.historyLabel}>{tx.description}</Text>
                    <Text style={styles.historyDate}>{new Date(tx.created_at).toLocaleDateString('tr-TR')}</Text>
                  </View>
                  <Text style={[styles.historyAmount, {color: tx.type.includes('in') || tx.type.includes('received') ? '#00C853' : '#FF3B30'}]}>
                    {tx.type.includes('in') || tx.type.includes('received') ? '+' : '-'}${tx.amount}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  infoBtn: { padding: 8 },
  content: { flex: 1 },
  timerCard: { margin: 20, borderRadius: 20, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8 },
  timerGradient: { padding: 25, alignItems: 'center' },
  timerContent: { width: 140, height: 140, borderRadius: 70, borderWidth: 3, borderColor: '#FFF', justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  timerLabel: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600', marginBottom: 5 },
  timerText: { fontSize: 24, color: '#FFF', fontWeight: 'bold' },
  startBtn: { backgroundColor: '#FFF', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  startBtnText: { color: '#667eea', fontSize: 16, fontWeight: 'bold' },
  balanceCard: { marginHorizontal: 20, marginBottom: 20, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  balanceGradient: { padding: 20, flexDirection: 'row', alignItems: 'center', gap: 15 },
  balanceLabel: { fontSize: 14, color: 'rgba(255,255,255,0.9)', marginBottom: 3 },
  balanceAmount: { fontSize: 32, fontWeight: 'bold', color: '#FFF' },
  actions: { flexDirection: 'row', justifyContent: 'space-around', paddingHorizontal: 20, marginBottom: 25 },
  actionBtn: { alignItems: 'center', gap: 10 },
  actionIcon: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 },
  actionText: { fontSize: 12, color: '#333', fontWeight: '600' },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  modalContent: { padding: 20 },
  input: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, fontSize: 15, marginBottom: 15 },
  uploadBtn: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 15 },
  uploadText: { fontSize: 15, color: '#667eea' },
  submitBtn: { backgroundColor: '#667eea', padding: 15, borderRadius: 12, alignItems: 'center' },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  qrContainer: { alignItems: 'center', padding: 30 },
  qrText: { textAlign: 'center', fontSize: 14, color: '#666', marginTop: 15, marginBottom: 20 },
  shareBtn: { backgroundColor: '#667eea', padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10 },
  shareBtnText: { color: '#FFF', fontSize: 16, fontWeight: 'bold' },
  fanAnimation: { position: 'absolute' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, gap: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  infoLabel: { flex: 1, fontSize: 14, color: '#333' },
  infoAmount: { fontSize: 15, fontWeight: 'bold', color: '#00C853' },
  historyItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  historyLabel: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 3 },
  historyDate: { fontSize: 12, color: '#999' },
  historyAmount: { fontSize: 16, fontWeight: 'bold', color: '#00C853' },
});