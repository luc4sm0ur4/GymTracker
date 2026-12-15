import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';

export interface BefitPillOption {
  id: string;
  title: string;
  subtitle?: string;
  subtitleAccent?: boolean;
}

interface BefitBottomSheetModalProps {
  visible: boolean;
  title: string;
  options: BefitPillOption[];
  selectedId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function BefitBottomSheetModal({
  visible,
  title,
  options,
  selectedId,
  onSelect,
  onClose,
}: BefitBottomSheetModalProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.modalOverlay}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onClose}
      >
        <TouchableOpacity activeOpacity={1} style={styles.befitSheet}>
          <View style={styles.sheetDragHandle} />
          <Text style={styles.befitSheetTitle}>{title}</Text>

          <View style={styles.befitPillsContainer}>
            {options.map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={
                    item.subtitle ? `${item.title}, ${item.subtitle}` : item.title
                  }
                  accessibilityState={{ selected: isSelected }}
                  style={[styles.befitPill, isSelected && styles.befitPillSelected]}
                  onPress={() => {
                    onSelect(item.id);
                    onClose();
                  }}
                >
                  <Text
                    style={[
                      styles.befitPillTitle,
                      isSelected && styles.befitPillTitleSelected,
                    ]}
                  >
                    {item.title}
                  </Text>

                  {item.subtitle ? (
                    <Text
                      style={[
                        item.subtitleAccent ? styles.befitPillEquation : styles.befitPillSub,
                        isSelected &&
                          (item.subtitleAccent
                            ? styles.befitPillEquationSelected
                            : styles.befitPillSubSelected),
                      ]}
                    >
                      {item.subtitle}
                    </Text>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  befitSheet: {
    backgroundColor: '#121824',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 42,
    borderTopWidth: 1,
    borderColor: '#1E293B',
  },
  sheetDragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#334155',
    alignSelf: 'center',
    marginBottom: 22,
  },
  befitSheetTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 34,
  },
  befitPillsContainer: {
    gap: 10,
  },
  befitPill: {
    width: '100%',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  befitPillSelected: {
    backgroundColor: '#1E293B',
  },
  befitPillTitle: {
    color: '#64748B',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  befitPillTitleSelected: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  befitPillSub: {
    color: '#475569',
    fontSize: 12,
    marginTop: 2,
    textAlign: 'center',
  },
  befitPillSubSelected: {
    color: '#94A3B8',
  },
  befitPillEquation: {
    color: '#475569',
    fontSize: 11,
    marginTop: 3,
    textAlign: 'center',
  },
  befitPillEquationSelected: {
    color: '#00ff00',
  },
});
