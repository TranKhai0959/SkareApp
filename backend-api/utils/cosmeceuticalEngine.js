const RULES = {
  Oily_Level_0: {
    summary: 'Da dầu khỏe, lỗ chân lông hoạt động mạnh nhưng chưa ghi nhận mụn viêm.',
    recommended_actives: ['Niacinamide 5-10%', 'BHA (Salicylic Acid 0.5-1%)', 'Zinc PCA', 'Hyaluronic Acid'],
    avoid_actives: ['Dầu khoáng nặng (Mineral Oil)', 'Bơ hạt mỡ đặc (Shea Butter)'],
    routine: {
      morning: 'Sữa rửa mặt tạo bọt dịu nhẹ -> Toner cân bằng -> Serum Niacinamide -> Kem chống nắng kiềm dầu',
      evening: 'Tẩy trang nước -> Sữa rửa mặt -> Tẩy tế bào chết BHA (2 lần/tuần) -> Gel dưỡng ẩm không dầu',
    },
  },
  Oily_Level_1: {
    summary: 'Da dầu kèm mụn nhẹ (mụn đầu đen, mụn cám hoặc vài nốt mụn viêm nhỏ).',
    recommended_actives: ['Salicylic Acid (BHA 2%)', 'Niacinamide 10%', 'Tea Tree Oil', 'Panthenol (B5)'],
    avoid_actives: ['Cồn khô nồng độ cao', 'Hạt scrub vật lý to gây xước nhân mụn'],
    routine: {
      morning: 'Rửa mặt dịu nhẹ -> Serum Niacinamide kiềm dầu -> Kem chống nắng Non-comedogenic',
      evening: 'Tẩy trang -> Rửa mặt -> BHA 2% (3 lần/tuần) -> Gel phục hồi B5',
    },
  },
  Oily_Level_2: {
    summary: 'Da dầu mụn trung bình đến nặng (nhiều mụn ẩn, mụn viêm đỏ rải rác).',
    recommended_actives: ['BHA 2%', 'Benzoyl Peroxide 2.5-5% (chấm mụn)', 'Azelaic Acid 10-15%', 'Ceramide nhẹ'],
    avoid_actives: ['Dầu dừa, dầu ô liu', 'Sản phẩm chứa hương liệu đậm đặc'],
    routine: {
      morning: 'Rửa mặt pH 5.5 -> Serum Azelaic Acid giảm thâm đỏ -> Kem chống nắng phổ rộng kiềm dầu',
      evening: 'Tẩy trang Micellar -> Rửa mặt -> Chấm Benzoyl Peroxide lên nốt viêm -> Dưỡng ẩm phục hồi hàng rào da',
    },
  },
  Dry_Level_0: {
    summary: 'Da khô thiếu ẩm, bề mặt dễ bong tróc nhưng ít nguy cơ mụn.',
    recommended_actives: ['Hyaluronic Acid đa phân tử', 'Ceramide NP/AP', 'Vitamin B5 (Panthenol)', 'Squalane'],
    avoid_actives: ['Sữa rửa mặt chứa Sulfate mạnh (SLS/SLES)', 'BHA nồng độ cao hằng ngày'],
    routine: {
      morning: 'Rửa mặt dạng sữa/kem không bọt -> Serum HA + B5 -> Kem dưỡng khóa ẩm Ceramide -> Kem chống nắng dưỡng ẩm',
      evening: 'Tẩy trang dạng sáp/dầu -> Rửa mặt dịu nhẹ -> Serum phục hồi -> Kem dưỡng ẩm chuyên sâu',
    },
  },
  Dry_Level_1: {
    summary: 'Da khô nhạy cảm kèm mụn nhẹ do hàng rào bảo vệ da suy yếu.',
    recommended_actives: ['PHA (Gluconolactone)', 'Azelaic Acid 10%', 'Centella Asiatica (Rau má)', 'Ceramide'],
    avoid_actives: ['AHA/BHA nồng độ cao', 'Benzoyl Peroxide toàn mặt gây khô rát'],
    routine: {
      morning: 'Rửa mặt dịu nhẹ -> Tinh chất rau má làm dịu -> Kem dưỡng Ceramide -> Kem chống nắng vật lý/lai dịu nhẹ',
      evening: 'Tẩy trang -> Rửa mặt -> Tẩy da chết PHA dịu nhẹ (2 lần/tuần) -> Kem phục hồi hàng rào da',
    },
  },
  Dry_Level_2: {
    summary: 'Da khô kèm mụn viêm mức trung bình/nặng — cần ưu tiên phục hồi màng ẩm song song trị mụn.',
    recommended_actives: ['Azelaic Acid 15%', 'Adapalene 0.1% (dùng cách ngày)', 'Panthenol B5', 'Ceramide'],
    avoid_actives: ['Tẩy tế bào chết vật lý', 'Rửa mặt quá 2 lần/ngày'],
    routine: {
      morning: 'Rửa mặt bằng sữa dịu nhẹ -> Serum B5 phục hồi -> Kem dưỡng ẩm -> Kem chống nắng',
      evening: 'Tẩy trang -> Rửa mặt -> Dưỡng ẩm lót -> Chấm hoạt chất trị mụn -> Khóa ẩm',
    },
  },
  Normal_Level_0: {
    summary: 'Làn da cân bằng lý tưởng, độ ẩm và lượng dầu ổn định.',
    recommended_actives: ['Vitamin C (L-Ascorbic / SAP)', 'Hyaluronic Acid', 'Niacinamide 5%', 'Peptides'],
    avoid_actives: ['Hoạt chất lột tẩy quá mạnh không cần thiết'],
    routine: {
      morning: 'Rửa mặt dịu nhẹ -> Serum Vitamin C chống oxy hóa -> Kem chống nắng SPF 50+',
      evening: 'Tẩy trang -> Rửa mặt -> Serum HA cấp ẩm -> Kem dưỡng duy trì',
    },
  },
  Normal_Level_1: {
    summary: 'Da thường có vài nốt mụn nhẹ do thay đổi thời tiết hoặc bít tắc tạm thời.',
    recommended_actives: ['Salicylic Acid 1-2%', 'Niacinamide 5%', 'Centella Asiatica'],
    avoid_actives: ['Mỹ phẩm trang điểm gốc dầu khó trôi'],
    routine: {
      morning: 'Rửa mặt -> Serum Niacinamide -> Kem chống nắng',
      evening: 'Tẩy trang -> Rửa mặt -> Chấm mụn BHA/Tràm trà -> Dưỡng ẩm nhẹ',
    },
  },
  Normal_Level_2: {
    summary: 'Da thường nhưng đang bùng phát mụn viêm mức trung bình/nặng.',
    recommended_actives: ['Benzoyl Peroxide 2.5%', 'Azelaic Acid 10%', 'Niacinamide', 'Panthenol B5'],
    avoid_actives: ['Tự ý nặn mụn gây thâm sẹo'],
    routine: {
      morning: 'Rửa mặt dịu nhẹ -> Serum Azelaic Acid -> Kem chống nắng',
      evening: 'Tẩy trang -> Rửa mặt -> Chấm nốt viêm -> Gel dưỡng phục hồi B5',
    },
  },
};

function evaluateSkinRule(skinType, acneLevel) {
  const cleanSkin = ['Oily', 'Dry', 'Normal'].includes(skinType) ? skinType : 'Normal';
  const cleanAcne = ['Level_0', 'Level_1', 'Level_2'].includes(acneLevel) ? acneLevel : 'Level_0';

  const ruleKey = `${cleanSkin}_${cleanAcne}`;
  const matchedRule = RULES[ruleKey] || RULES.Normal_Level_0;

  const adviceText =
    `${matchedRule.summary}\n` +
    `• Hoạt chất khuyên dùng: ${matchedRule.recommended_actives.join(', ')}.\n` +
    `• Cần tránh: ${matchedRule.avoid_actives.join(', ')}.\n` +
    `• Gợi ý Sáng: ${matchedRule.routine.morning}.\n` +
    `• Gợi ý Tối: ${matchedRule.routine.evening}.`;

  return {
    skin_type: cleanSkin,
    acne_level: cleanAcne,
    summary: matchedRule.summary,
    recommended_actives: matchedRule.recommended_actives,
    avoid_actives: matchedRule.avoid_actives,
    routine: matchedRule.routine,
    advice_text: adviceText,
  };
}

module.exports = { evaluateSkinRule };