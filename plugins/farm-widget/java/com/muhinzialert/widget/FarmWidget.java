package com.muhinzialert.widget;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.widget.RemoteViews;
import com.muhinzialert.R;

public class FarmWidget extends AppWidgetProvider {
  @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
    for (int id : ids) {
      RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.farm_widget);
      link(context, views, R.id.widget_crops, "crops", 1);
      link(context, views, R.id.widget_livestock, "livestock", 2);
      link(context, views, R.id.widget_alerts, "alerts", 3);
      manager.updateAppWidget(id, views);
    }
  }
  private void link(Context context, RemoteViews views, int view, String route, int request) {
    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse("muhinzialert://" + route));
    intent.setPackage(context.getPackageName());
    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
    views.setOnClickPendingIntent(view, PendingIntent.getActivity(context, request, intent,
      PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
  }
}
