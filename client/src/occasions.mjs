export const occasions = [
  ["birthday","Birthday","عيد ميلاد","M3 21h18M4 21V11h16v10M4 15q2 3 4 0t4 0 4 0 4 0M8 11V8m4 3V8m4 3V8M8 5V4m4 1V2m4 3V4"],
  ["anniversary","Anniversary","ذكرى الزواج","M13 14a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM22 14a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0ZM12 2v3M6 3l2 2m10-2-2 2"],
  ["wedding","Wedding","زفاف","M7 2h10l4 5-9 8-9-8zM3 7h18M12 2 8 7l4 8 4-8zM5 13a8 8 0 0 0 14 0"],
  ["newborn","Newborn","مولود جديد","M2 10h19a9 9 0 0 1-18 0M4 10a8 8 0 0 1 8-8v8m7 0 2-4h2M9 20a2 2 0 1 1-4 0m14 0a2 2 0 1 1-4 0"],
  ["graduation","Graduation","تخرّج","M1 9l11-5 11 5-11 5zM5 11v6q7 5 14 0v-6M22 10v7"],
  ["love","Love & Romance","حب ورومانسية","M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5zM6 9q0-2 2-2"],
  ["congratulations","Congratulations","تهنئة","M3 21 7 8l9 9zM6 13l5 5M11 7q4-2 2-5m3 7 5-5m-4 9q3-3 5 0M17 2v2m3 12v2M3 5v2"],
  ["ramadan-eid","Ramadan & Eid","رمضان والعيد","M19 16A9 9 0 0 1 9 3a9.5 9.5 0 1 0 10 13ZM18 2l1.2 3.8L23 7l-3.8 1.2L18 12l-1.2-3.8L13 7l3.8-1.2z"],
  ["christmas","Christmas","عيد الميلاد المجيد","M12 2 7 9h3l-5 5h4l-6 5h18l-6-5h4l-5-5h3ZM12 19v3M9 22h6"],
  ["diwali","Diwali","ديوالي","M2 12h20c-1 5-5 8-10 8S3 17 2 12ZM5 15q2 2 4 0t4 0 4 0 2 0M12 10c-4 0-4-4 0-9 0 4 4 5 2 8q-1 1-2 1ZM8 22h8M4 6l2 2m14-2-2 2"],
  ["just-because","Just Because","بدون مناسبة","M2 8h20v4H2zM4 12v9h16v-9M12 8v13M12 8Q2 8 6 3q4-2 6 5Zm0 0q10 0 6-5-4-2-6 5Z"],
];

export function belongs(product, id) {
  return product?.isActive !== false && Array.isArray(product?.occasions) &&
    product.occasions.includes(id);
}

export function collections(products, catalog = occasions) {
  return catalog.filter(([id]) => products.some(product => belongs(product, id)));
}
