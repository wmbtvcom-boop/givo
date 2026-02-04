import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, RefreshControl, ActivityIndicator, Modal, TextInput, TouchableWithoutFeedback, KeyboardAvoidingView, Platform, Alert, Clipboard } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import * as Animatable from 'react-native-animatable';

const BACKEND_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;


// Story Viewer Modal Component
const StoryViewerModal = ({ 
  visible, 
  stories, 
  onClose 
}: { 
  visible: boolean; 
  stories: Story[]; 
  onClose: () => void;
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!visible || stories.length === 0) return null;

  const currentStory = stories[currentIndex];

  return (
    <Modal visible={visible} animationType="fade">
      <View style={{flex: 1, backgroundColor: '#000'}}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={{position: 'absolute', top: 50, right: 20, zIndex: 10}}>
            <Ionicons name="close" size={32} color="#FFF" />
          </View>
        </TouchableWithoutFeedback>
        
        <Image source={{ uri: currentStory.media_uri }} style={{width: '100%', height: '100%'}} resizeMode="contain" />
        
        <LinearGradient colors={['rgba(0,0,0,0.8)', 'transparent']} style={{position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 50, paddingHorizontal: 20, paddingBottom: 20}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 10}}>
            <View style={{width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center'}}>
              <Ionicons name="person" size={20} color="#8A2BE2" />
            </View>
            <Text style={{fontSize: 16, fontWeight: 'bold', color: '#FFF'}}>@{currentStory.username}</Text>
          </View>
        </LinearGradient>
        
        {currentStory.comment && (
          <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={{position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20}}>
            <Text style={{fontSize: 15, color: '#FFF'}}>{currentStory.comment}</Text>
          </LinearGradient>
        )}
      </View>
    </Modal>
  );
};


interface Story {
  _id: string;
  user_id: string;
  username: string;
  media_uri: string;
  media_type: string;
  comment?: string;
  budget?: number;
  likes: string[];
  comments: any[];
  donations: any[];
  created_at: string;
}

export default function Stories() {
  const { user, token } = useAuth();
  const router = useRouter();
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCommentModal, setShowCommentModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showStoryViewer, setShowStoryViewer] = useState(false);
  const [viewingStories, setViewingStories] = useState<Story[]>([]);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [selectedUserProfile, setSelectedUserProfile] = useState<any>(null);
  const [friendshipStatus, setFriendshipStatus] = useState<string>('');
  const [friendRequestId, setFriendRequestId] = useState<string>('');
  const [commentText, setCommentText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMenu, setShowMenu] = useState<string | null>(null);
  const lastTap = useRef<{[key: string]: number}>({});

  useEffect(() => {
    if (user && token) loadStories();
  }, [user, token]);

  useEffect(() => {
    if (selectedUserProfile && token) {
      loadFriendshipStatus();
    }
  }, [selectedUserProfile]);

  const loadFriendshipStatus = async () => {
    if (!token || !selectedUserProfile?.user_id) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/friends/status/${selectedUserProfile.user_id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFriendshipStatus(response.data.status);
      if (response.data.request_id) {
        setFriendRequestId(response.data.request_id);
      }
    } catch (error) {
      console.error('Error loading friendship status:', error);
    }
  };

  useEffect(() => {
    if (user && token) loadStories();
  }, [user, token]);

  const loadStories = async () => {
    if (!token) return;
    try {
      const response = await axios.get(`${BACKEND_URL}/api/stories`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setStories(response.data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleDoubleTap = async (storyId: string) => {
    const now = Date.now();
    if (lastTap.current[storyId] && now - lastTap.current[storyId] < 300) {
      await handleLike(storyId);
    }
    lastTap.current[storyId] = now;
  };

  const handleLike = async (storyId: string) => {
    if (!token) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${storyId}/like`, {}, 
        { headers: { Authorization: `Bearer ${token}` } });
      loadStories();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const submitComment = async () => {
    if (!token || !selectedStory || !commentText.trim()) return;
    try {
      await axios.post(`${BACKEND_URL}/api/stories/${selectedStory._id}/comment`,
        { text: commentText },
        { headers: { Authorization: `Bearer ${token}` } });
      setCommentText('');
      setShowCommentModal(false);
      loadStories();
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const searchResults = searchQuery 
    ? stories.filter(s => s.username.toLowerCase().includes(searchQuery.toLowerCase()))
    : stories;

  // Separate short-term stories (24hr, 48hr) for circles
  const shortStories = stories.filter(s => s.duration === '24hr' || s.duration === '48hr');
  const longStories = stories.filter(s => s.duration !== '24hr' && s.duration !== '48hr');

  // Group short stories by user for circles
  const userStories = shortStories.reduce((acc: any, story) => {
    if (!acc[story.username]) {
      acc[story.username] = [];
    }
    acc[story.username].push(story);
    return acc;
  }, {});

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#8A2BE2', '#4169E1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.header}>
        <Text style={styles.headerTitle}>Hikayeler</Text>
        <TouchableOpacity onPress={() => setShowSearchModal(true)} style={styles.searchBtn}>
          <Ionicons name="search" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Story Circles */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.storyCircles}>
        {/* Your Story */}
        <TouchableOpacity style={styles.storyCircleItem} onPress={() => router.push('/(tabs)/camera')}>
          <LinearGradient colors={['#8A2BE2', '#4169E1']} style={styles.storyCircle}>
            <Ionicons name="add" size={30} color="#FFF" />
          </LinearGradient>
          <Text style={styles.storyCircleText}>Your Story</Text>
        </TouchableOpacity>

        {/* Other Users' Stories */}
        {Object.keys(userStories).map((username, index) => (
          <TouchableOpacity 
            key={index} 
            style={styles.storyCircleItem}
            onPress={() => {
              setViewingStories(userStories[username]);
              setShowStoryViewer(true);
            }}
          >
            <LinearGradient 
              colors={['#FF6B9D', '#C06C84', '#6C5B7B']} 
              style={styles.storyCircleBorder}
            >
              <View style={styles.storyCircle}>
                <Ionicons name="person" size={30} color="#8A2BE2" />
              </View>
            </LinearGradient>
            <Text style={styles.storyCircleText} numberOfLines={1}>{username}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView style={styles.content} contentContainerStyle={{paddingTop: 20}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadStories(); }} tintColor="#8A2BE2" />}>
        {loading ? (
          <View style={{padding: 40, alignItems: 'center'}}>
            <ActivityIndicator size="large" color="#8A2BE2" />
          </View>
        ) : longStories.length > 0 ? (
          longStories.map((story) => (
            <View key={story._id} style={styles.storyCard}>
              <View style={styles.storyHeader}>
                <TouchableOpacity 
                  style={styles.userInfo} 
                  onPress={() => {
                    setSelectedUserProfile({ username: story.username, user_id: story.user_id });
                    setShowProfileModal(true);
                  }}
                >
                  <View style={styles.avatar}><Ionicons name="person" size={20} color="#8A2BE2" /></View>
                  <Text style={styles.username}>@{story.username}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setShowMenu(showMenu === story._id ? null : story._id)}>
                  <Ionicons name="ellipsis-vertical" size={20} color="#333" />
                </TouchableOpacity>
              </View>

              {showMenu === story._id && (
                <View style={styles.menu}>
                  {story.user_id === user?.email ? (


        </View>
      </Modal>

      {/* Story Viewer */}
      <StoryViewerModal 
        visible={showStoryViewer}
        stories={viewingStories}
        onClose={() => setShowStoryViewer(false)}
      />

                    <TouchableOpacity style={styles.menuItem} onPress={() => Alert.alert('Delete', 'Hikaye silinecek')}>
                      <Ionicons name="trash-outline" size={20} color="#FF3B30" />
                      <Text style={[styles.menuText, {color: '#FF3B30'}]}>Delete</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity style={styles.menuItem} onPress={() => Alert.alert('Report', 'Rapor edildi')}>
                      <Ionicons name="flag-outline" size={20} color="#FF3B30" />
                      <Text style={[styles.menuText, {color: '#FF3B30'}]}>Report</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.menuItem} onPress={() => { Clipboard.setString(story.media_uri); Alert.alert('Copied', 'Link kopyalandı'); }}>
                    <Ionicons name="link-outline" size={20} color="#333" />
                    <Text style={styles.menuText}>Copy Link</Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableWithoutFeedback onPress={() => handleDoubleTap(story._id)}>
                <View style={styles.mediaContainer}>
                  <Image source={{ uri: story.media_uri }} style={styles.mediaImage} resizeMode="cover" />
                </View>
              </TouchableWithoutFeedback>

              {story.comment && <Text style={styles.comment}>{story.comment}</Text>}

              {/* Viewed By */}
              {story.viewed_by && story.viewed_by.length > 0 && (
                <View style={{paddingHorizontal: 15, paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#F0F0F0'}}>
                  <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
                    <Ionicons name="eye-outline" size={16} color="#666" />
                    <Text style={{fontSize: 13, color: '#666'}}>{story.viewed_by.length} kişi gördü</Text>
                  </View>
                </View>
              )}

              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleLike(story._id)}>
                  <Ionicons name={story.likes.includes(user?.email || '') ? 'heart' : 'heart-outline'} size={24} color={story.likes.includes(user?.email || '') ? '#FF3B30' : '#333'} />
                  <Text style={styles.actionText}>{story.likes.length}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => { setSelectedStory(story); setShowCommentModal(true); }}>
                  <Ionicons name="chatbubble-outline" size={22} color="#333" />
                  <Text style={styles.actionText}>{story.comments.length}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => Alert.alert('Donate', 'Bağış yapılacak')}>
                  <Ionicons name="cash-outline" size={22} color="#00C853" />
                  <Text style={styles.actionText}>Donate</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <View style={{alignItems: 'center', paddingVertical: 60}}>
            <Ionicons name="sparkles-outline" size={80} color="#8A2BE2" />
            <Text style={{fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 20}}>Henüz Hikaye Yok</Text>
          </View>
        )}
      </ScrollView>

      {/* User Profile Modal */}
      <Modal visible={showProfileModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.profileModal}>
            <View style={{alignItems: 'center', marginBottom: 25}}>
              <View style={styles.profileImage}>
                <Ionicons name="person" size={50} color="#8A2BE2" />
              </View>
              <Text style={styles.profileName}>@{selectedUserProfile?.username}</Text>
              
              <TouchableOpacity 
                style={{position: 'absolute', right: 0, top: 0, padding: 8}}
                onPress={() => {
                  Alert.alert(
                    'Options',
                    '',
                    [
                      { text: 'Report User', onPress: () => Alert.alert('Reported', 'User reported'), style: 'destructive' },
                      { text: 'Block User', onPress: () => Alert.alert('Blocked', 'User blocked'), style: 'destructive' },
                      { text: 'Share Profile', onPress: () => Alert.alert('Share', 'Profile shared') },
                      { text: 'Cancel', style: 'cancel' }
                    ]
                  );
                }}
              >
                <Ionicons name="ellipsis-horizontal" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={{flexDirection: 'row', gap: 10, marginBottom: 20}}>
              <TouchableOpacity 
                style={styles.profileBtn}
                onPress={() => {
                  setShowProfileModal(false);
                  Alert.alert('View', `${selectedUserProfile?.username} stories`);
                }}
              >
                <Ionicons name="eye" size={20} color="#FFF" />
                <Text style={styles.profileBtnText}>View</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.profileBtn, {backgroundColor: '#00C853'}]}
                onPress={() => {
                  setShowProfileModal(false);
                  router.push('/(tabs)/chat');
                }}
              >
                <Ionicons name="chatbubble" size={20} color="#FFF" />
                <Text style={styles.profileBtnText}>Chat</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.closeBtn} onPress={() => setShowProfileModal(false)}>
              <Text style={styles.closeBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Comment Modal */}
      <Modal visible={showCommentModal} animationType="slide" transparent={true}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{flex: 1, justifyContent: 'flex-end'}}>
          <TouchableWithoutFeedback onPress={() => setShowCommentModal(false)}>
            <View style={{flex: 1, backgroundColor: 'rgba(0,0,0,0.5)'}} />
          </TouchableWithoutFeedback>
          <View style={{backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20, maxHeight: '70%'}}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15}}>
              <Text style={{fontSize: 18, fontWeight: 'bold'}}>Yorumlar</Text>
              <TouchableOpacity onPress={() => setShowCommentModal(false)}>
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{maxHeight: 300}}>
              {selectedStory?.comments.map((c, i) => (
                <View key={i} style={{marginBottom: 15}}>
                  <Text style={{fontSize: 14, fontWeight: '600', color: '#8A2BE2'}}>@{c.username}</Text>
                  <Text style={{fontSize: 14, color: '#333', marginTop: 3}}>{c.text}</Text>
                </View>
              ))}
            </ScrollView>
            <View style={{flexDirection: 'row', gap: 10, marginTop: 15}}>
              <TextInput style={{flex: 1, backgroundColor: '#F5F5F5', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10}} placeholder="Yorum yaz..." value={commentText} onChangeText={setCommentText} />
              <TouchableOpacity onPress={submitComment}>
                <Ionicons name="send" size={24} color="#8A2BE2" />
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Search Modal */}
      <Modal visible={showSearchModal} animationType="slide">
        <View style={{flex: 1, backgroundColor: '#F5F5F5'}}>
          <LinearGradient colors={['#8A2BE2', '#4169E1']} style={{paddingTop: 50, paddingBottom: 15, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', gap: 15}}>
            <TouchableOpacity onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
              <Ionicons name="arrow-back" size={28} color="#FFF" />
            </TouchableOpacity>
            <View style={{flex: 1, flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, gap: 10}}>
              <Ionicons name="search" size={20} color="#FFF" />
              <TextInput style={{flex: 1, color: '#FFF', fontSize: 16}} placeholder="Ara..." value={searchQuery} onChangeText={setSearchQuery} placeholderTextColor="rgba(255,255,255,0.7)" autoFocus />
            </View>
          </LinearGradient>
          <ScrollView>
            {searchResults.map(s => (
              <TouchableOpacity key={s._id} style={{flexDirection: 'row', backgroundColor: '#FFF', marginHorizontal: 20, marginTop: 15, padding: 12, borderRadius: 12, gap: 12}} onPress={() => { setShowSearchModal(false); setSearchQuery(''); }}>
                <Image source={{ uri: s.media_uri }} style={{width: 60, height: 60, borderRadius: 8}} />
                <View style={{flex: 1}}>
                  <Text style={{fontSize: 16, fontWeight: '600'}}>@{s.username}</Text>
                  {s.comment && <Text style={{fontSize: 13, color: '#666'}} numberOfLines={1}>{s.comment}</Text>}
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 50, paddingBottom: 20, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFF' },
  searchBtn: { padding: 8 },
  
  storyCircles: { paddingVertical: 10, paddingHorizontal: 10, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', maxHeight: 110 },
  storyCircleItem: { alignItems: 'center', marginHorizontal: 6, width: 70 },
  storyCircleBorder: { width: 64, height: 64, borderRadius: 32, padding: 2, marginBottom: 5 },
  storyCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#FFF', justifyContent: 'center', alignItems: 'center' },
  storyCircleText: { fontSize: 11, color: '#333', maxWidth: 70, textAlign: 'center' },
  
  content: { flex: 1 },
  storyCard: { backgroundColor: '#FFF', marginHorizontal: 20, marginBottom: 15, borderRadius: 15, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 4 },
  storyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15 },
  userInfo: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center' },
  username: { fontSize: 16, fontWeight: '600', color: '#333' },
  menu: { backgroundColor: '#FFF', marginHorizontal: 15, marginBottom: 10, borderRadius: 12, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 5, elevation: 3 },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  menuText: { fontSize: 15, color: '#333' },
  mediaContainer: { width: '100%', height: 180, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  mediaImage: { width: '100%', height: '100%' },
  comment: { padding: 15, fontSize: 14, color: '#333' },
  actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 15, paddingVertical: 12, borderTopWidth: 1, borderTopColor: '#F0F0F0', gap: 20 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  actionText: { fontSize: 14, color: '#666', fontWeight: '600' },
  
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  profileModal: { backgroundColor: '#FFF', borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 20 },
  profileImage: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F0F0F0', justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  profileName: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  profileBtn: { flex: 1, backgroundColor: '#8A2BE2', padding: 15, borderRadius: 12, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8 },
  profileBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  closeBtn: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 15 },
  closeBtnText: { color: '#333', fontSize: 15, fontWeight: '600' },
});
