import React, {useState, useCallback} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  TextInput,
  Share,
  Alert,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useTranslation} from 'react-i18next';
import {MeasurementStore, type Measurement} from '../storage';
import {Colors, Radius} from '../theme';

export default function HistoryScreen({navigation}: any) {
  const {t} = useTranslation();
  const [items, setItems] = useState<Measurement[]>([]);
  const [query, setQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      setItems(MeasurementStore.getAll());
    }, []),
  );

  const filtered = query.trim()
    ? items.filter(m =>
        m.label.toLowerCase().includes(query.toLowerCase()),
      )
    : items;

  const exportCSV = async () => {
    const csv = MeasurementStore.toCSV();
    await Share.share({
      message: csv,
      title: 'My measurements',
    });
  };

  const confirmDelete = (id: string) => {
    Alert.alert('Delete?', 'Remove this measurement?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          MeasurementStore.delete(id);
          setItems(MeasurementStore.getAll());
        },
      },
    ]);
  };

  const accColor = (a: string) =>
    a === 'good' ? Colors.teal : a === 'fair' ? Colors.amber : Colors.red;

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    const today = new Date();
    const diffDays = Math.floor(
      (today.setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) /
        86400000,
    );
    if (diffDays === 0)
      return `Today ${d.toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    if (diffDays === 1) return 'Yesterday';
    return d.toLocaleDateString('en-IN');
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => navigation.goBack()}>
          <Text style={s.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={s.heading}>{t('history.title')}</Text>
      </View>

      {/* Search */}
      <View style={s.searchWrap}>
        <TextInput
          style={s.searchInput}
          placeholder={t('history.search')}
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      {/* List or empty state */}
      {filtered.length === 0 ? (
        <View style={s.emptyWrap}>
          <Text style={s.emptyTitle}>{t('history.empty')}</Text>
          <Text style={s.emptySub}>{t('history.empty_sub')}</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={m => m.id}
          contentContainerStyle={s.list}
          renderItem={({item}) => (
            <TouchableOpacity
              style={s.row}
              onLongPress={() => confirmDelete(item.id)}>
              <View style={[s.rowIcon, {backgroundColor: Colors.tealGhost}]}>
                <View
                  style={{
                    width: 12,
                    height: 2,
                    backgroundColor: Colors.teal,
                    borderRadius: 1,
                  }}
                />
              </View>
              <View style={s.rowBody}>
                <Text style={s.rowTitle} numberOfLines={1}>
                  {item.label || t('history.no_name')}
                </Text>
                <Text style={s.rowSub}>{formatDate(item.timestamp)}</Text>
              </View>
              <View style={s.rowRight}>
                <Text style={[s.rowValue, {color: Colors.teal}]}>
                  {item.value.toFixed(1)} {item.unit}
                </Text>
                <View
                  style={[
                    s.accDot,
                    {backgroundColor: accColor(item.accuracy)},
                  ]}
                />
              </View>
            </TouchableOpacity>
          )}
        />
      )}

      {/* Export button */}
      <TouchableOpacity style={s.exportBtn} onPress={exportCSV}>
        <Text style={s.exportTxt}>{t('history.share_csv')}</Text>
      </TouchableOpacity>
    </View>
  );
}

const s = StyleSheet.create({
  container: {flex: 1, backgroundColor: Colors.lightBg},
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 12,
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.lightBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {fontSize: 20, color: Colors.textPrimary},
  heading: {fontSize: 18, fontWeight: '500', color: Colors.textPrimary},
  searchWrap: {paddingHorizontal: 16, marginBottom: 8},
  searchInput: {
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.lightCard,
    borderWidth: 0.5,
    borderColor: Colors.lightBorder,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  list: {paddingHorizontal: 16, paddingBottom: 90},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.lightBorder,
  },
  rowIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  rowBody: {flex: 1},
  rowTitle: {fontSize: 13, fontWeight: '500', color: Colors.textPrimary},
  rowSub: {fontSize: 11, color: Colors.textMuted, marginTop: 1},
  rowRight: {alignItems: 'flex-end', gap: 4},
  rowValue: {fontSize: 13, fontWeight: '500'},
  accDot: {width: 6, height: 6, borderRadius: 3},
  emptyWrap: {flex: 1, alignItems: 'center', justifyContent: 'center'},
  emptyTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  emptySub: {fontSize: 13, color: Colors.textMuted, marginTop: 4},
  exportBtn: {
    margin: 16,
    height: 46,
    borderRadius: Radius.lg,
    borderWidth: 0.5,
    borderColor: Colors.lightBorderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.lightCard,
  },
  exportTxt: {fontSize: 13, color: Colors.textSecondary},
});
