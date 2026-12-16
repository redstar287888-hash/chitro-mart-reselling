if (!currentUser) {
      window.showToast("অর্ডার করতে আগে Login বা Sign Up করুন!", "error");
      setTimeout(() => { window.location.href = "/dashboard.html"; }, 1200);
      return;
    }
    if (currentProfile?.verification_status !== "verified") {
      window.showToast("অর্ডার করার আগে আপনার Profile ভেরিফাই করে অ্যাডমিনের অনুমোদন নিন!", "error");
      setTimeout(() => { window.location.href = "/dashboard.html?verify=1"; }, 1400);
      return;
    }
